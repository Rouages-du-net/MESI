// Calculs de supervision : statistiques de durées, histogrammes, cardinalité, compteurs
// (chapitre 13 du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/supervision.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici. Les fonctions qui imitent PromQL ont été comparées aux
// résultats de `promtool test rules` (Prometheus 2.45).

// ---------------------------------------------------------------------------
// Moyenne et centiles
// ---------------------------------------------------------------------------

export function moyenne(valeurs: number[]): number {
  if (valeurs.length === 0) return NaN;
  return valeurs.reduce((s, v) => s + v, 0) / valeurs.length;
}

/** Centile p (0-100) par la méthode du rang le plus proche, comme le script Python du livre. */
export function centile(valeurs: number[], p: number): number {
  if (valeurs.length === 0) return NaN;
  const v = [...valeurs].sort((a, b) => a - b);
  // Arrondi au pair, comme round() en Python, pour retrouver exactement les rangs du livre.
  const x = (p / 100) * v.length;
  const plancher = Math.floor(x);
  const r = x - plancher === 0.5 ? (plancher % 2 === 0 ? plancher : plancher + 1) : Math.round(x);
  const rang = Math.max(1, r);
  return v[Math.min(rang, v.length) - 1];
}

/**
 * Inverse de la fonction de répartition de la loi normale centrée réduite
 * (approximation d'Acklam, erreur relative inférieure à 1,2e-9).
 */
export function probitNormale(p: number): number {
  if (p <= 0 || p >= 1) throw new RangeError('p doit être strictement entre 0 et 1.');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const bas = 0.02425;
  if (p < bas) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - bas) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * `n` valeurs régulièrement réparties selon une loi normale (moyenne, écart-type), sans hasard :
 * la i-ème valeur est le quantile (i + 0,5) / n. Les valeurs négatives sont ramenées à 0.
 */
export function echantillonNormal(n: number, moy: number, ecart: number): number[] {
  return Array.from({ length: n }, (_, i) => Math.max(0, moy + ecart * probitNormale((i + 0.5) / n)));
}

export interface ParametresLatence {
  total: number;
  /** Part des requêtes lentes, entre 0 et 1. */
  partLentes: number;
  normaleMs: number;
  ecartNormaleMs: number;
  lenteMs: number;
  ecartLenteMs: number;
}

/** Durées d'un service dont une part des requêtes reste bloquée (verrou, délai d'attente). */
export function dureesSimulees(p: ParametresLatence): number[] {
  const lentes = Math.round(p.total * p.partLentes);
  return [
    ...echantillonNormal(p.total - lentes, p.normaleMs, p.ecartNormaleMs),
    ...echantillonNormal(lentes, p.lenteMs, p.ecartLenteMs),
  ];
}

// ---------------------------------------------------------------------------
// Histogrammes (sémantique de histogram_quantile de Prometheus)
// ---------------------------------------------------------------------------

export interface Tranche {
  /** Borne supérieure (« le » : less or equal) ; Infinity pour la tranche +Inf. */
  le: number;
  /** Nombre cumulé de mesures inférieures ou égales à la borne (ou débit cumulé). */
  cumul: number;
}

/**
 * Centile approché d'un histogramme cumulatif, comme histogram_quantile() de Prometheus :
 * interpolation linéaire dans la tranche qui contient le rang ; si ce rang tombe dans la tranche
 * +Inf, la fonction renvoie la borne de la dernière tranche finie ; la première tranche commence
 * à 0 (si sa borne est positive).
 */
export function histogramQuantile(q: number, tranches: Tranche[]): number {
  if (q < 0) return -Infinity;
  if (q > 1) return Infinity;
  const t = [...tranches].sort((a, b) => a.le - b.le);
  if (t.length < 2 || t[t.length - 1].le !== Infinity) return NaN;
  const total = t[t.length - 1].cumul;
  if (total === 0) return NaN;
  const rang = q * total;
  let b = t.findIndex((x) => x.cumul >= rang);
  if (b === -1) b = t.length - 1;
  if (b === t.length - 1) return t[t.length - 2].le;
  if (b === 0 && t[0].le <= 0) return t[0].le;
  const debut = b === 0 ? 0 : t[b - 1].le;
  const fin = t[b].le;
  const avant = b === 0 ? 0 : t[b - 1].cumul;
  const dans = t[b].cumul - avant;
  return debut + (fin - debut) * ((rang - avant) / dans);
}

/** Additionne des histogrammes tranche par tranche (« sum by (le) »). Mêmes bornes exigées. */
export function sommeHistogrammes(histos: Tranche[][]): Tranche[] {
  const bornes = histos[0].map((x) => x.le);
  for (const h of histos) {
    if (h.length !== bornes.length || h.some((x, i) => x.le !== bornes[i])) {
      throw new Error('Les histogrammes doivent avoir les mêmes tranches.');
    }
  }
  return bornes.map((le, i) => ({ le, cumul: histos.reduce((s, h) => s + h[i].cumul, 0) }));
}

/** Range des durées dans des tranches cumulatives (la tranche +Inf est ajoutée). */
export function versHistogramme(valeurs: number[], bornes: number[]): Tranche[] {
  const triees = [...bornes].filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  return [...triees, Infinity].map((le) => ({ le, cumul: valeurs.filter((v) => v <= le).length }));
}

// ---------------------------------------------------------------------------
// Cardinalité
// ---------------------------------------------------------------------------

/** Nombre de séries d'un compteur : produit des nombres de valeurs de chaque étiquette. */
export function cardinaliteCompteur(valeursParEtiquette: number[]): number {
  return valeursParEtiquette.reduce((p, n) => p * n, 1);
}

/**
 * Nombre de séries d'un histogramme classique : une par tranche (+Inf comprise), plus _sum et
 * _count. Les tranches par défaut des bibliothèques clientes de Prometheus sont 11 bornes finies
 * (de 5 ms à 10 s) plus +Inf, soit 12 tranches.
 */
export function cardinaliteHistogramme(valeursParEtiquette: number[], tranches: number): number {
  return cardinaliteCompteur(valeursParEtiquette) * (tranches + 2);
}

// ---------------------------------------------------------------------------
// Compteurs : augmentation et débit, avec remises à zéro
// ---------------------------------------------------------------------------

export interface Releve {
  /** Instant du relevé, en secondes. */
  t: number;
  valeur: number;
}

/**
 * Augmentation d'un compteur entre le premier et le dernier relevé. Une baisse est interprétée
 * comme une remise à zéro (redémarrage) : l'augmentation repart de la nouvelle valeur. C'est le
 * principe de increase() de Prometheus, sans l'extrapolation aux bords de la fenêtre.
 */
export function augmentation(releves: Releve[]): number {
  let total = 0;
  for (let i = 1; i < releves.length; i++) {
    const d = releves[i].valeur - releves[i - 1].valeur;
    total += d >= 0 ? d : releves[i].valeur;
  }
  return total;
}

/** Débit moyen par seconde entre le premier et le dernier relevé (principe de rate()). */
export function debit(releves: Releve[]): number {
  if (releves.length < 2) return NaN;
  const duree = releves[releves.length - 1].t - releves[0].t;
  return duree > 0 ? augmentation(releves) / duree : NaN;
}

/** Ce que donne l'erreur « sum puis rate » : la somme des compteurs traitée comme un compteur. */
export function debitDeLaSomme(series: Releve[][]): number {
  const somme = series[0].map((r, i) => ({ t: r.t, valeur: series.reduce((s, x) => s + x[i].valeur, 0) }));
  return debit(somme);
}

/** Relevés d'un compteur qui croît à `parSeconde`, avec un redémarrage éventuel à `redemarrageT`. */
export function compteurSimule(
  parSeconde: number,
  depart: number,
  intervalle: number,
  releves: number,
  redemarrageT?: number,
): Releve[] {
  return Array.from({ length: releves }, (_, i) => {
    const t = i * intervalle;
    const valeur =
      redemarrageT !== undefined && t >= redemarrageT ? (t - redemarrageT) * parSeconde : depart + t * parSeconde;
    return { t, valeur };
  });
}

// ---------------------------------------------------------------------------
// Prévision linéaire et taux
// ---------------------------------------------------------------------------

/** Valeur prévue dans `dansH` heures si la tendance (unités par heure) se poursuit. */
export function previsionLineaire(valeurActuelle: number, pente: number, dansH: number): number {
  return valeurActuelle + pente * dansH;
}

/** Heures avant d'atteindre zéro à pente constante (négative) ; Infinity si la pente est ≥ 0. */
export function heuresAvantZero(valeurActuelle: number, pente: number): number {
  return pente < 0 ? valeurActuelle / -pente : Infinity;
}

/** Taux d'erreur : rapport de deux débits (sum(rate(erreurs)) / sum(rate(total))). */
export function tauxErreur(erreursParS: number, totalParS: number): number {
  return totalParS > 0 ? erreursParS / totalParS : NaN;
}

/** Compteur 32 bits : secondes avant de revenir à zéro à un débit donné (octets par seconde). */
export function secondesAvantTourCompteur(bits: number, octetsParS: number): number {
  return 2 ** bits / octetsParS;
}
