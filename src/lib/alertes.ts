// Calculs du chapitre 16 : règles d'alerte, Alertmanager, détection d'écart (partie IV du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/alertes.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions :
// - le temps est compté en minutes ; la valeur d'indice t d'une série d'incréments est le nombre
//   d'événements de la minute qui se termine à t ;
// - les parts (taux d'erreur, objectifs) sont des fractions : 0,6 pour 60 %.

// ---------------------------------------------------------------------------
// Règles d'alerte évaluées minute par minute (section 16.3)
// ---------------------------------------------------------------------------

export type EtatAlerte = 'inactive' | 'pending' | 'firing';

/**
 * Part d'erreurs sur les `fenetre` dernières minutes à la minute t : incréments des minutes
 * t − fenetre + 1 à t. C'est ce que renvoie le rapport de deux `rate(...[fenetre])` dans
 * Prometheus 2.x (fenêtre fermée), vérifié avec promtool 2.45 sur les tests du livre.
 */
export function tauxSurFenetre(erreurs: number[], total: number[], t: number, fenetre: number): number {
  let e = 0;
  let n = 0;
  for (let i = Math.max(0, t - fenetre + 1); i <= t; i++) {
    e += erreurs[i] ?? 0;
    n += total[i] ?? 0;
  }
  return n > 0 ? e / n : 0;
}

/**
 * États successifs d'une règle d'alerte : la condition doit rester vraie `pour` minutes
 * (clause `for`) avant de passer de pending à firing ; dès qu'elle est fausse, l'alerte
 * redevient inactive (résolue).
 */
export function etatsAvecPour(condition: boolean[], pour: number): EtatAlerte[] {
  let actifDepuis: number | null = null;
  return condition.map((vrai, t) => {
    if (!vrai) {
      actifDepuis = null;
      return 'inactive';
    }
    if (actifDepuis === null) actifDepuis = t;
    return t - actifDepuis >= pour ? 'firing' : 'pending';
  });
}

export interface Scenario {
  /** Requêtes par minute. */
  debit: number;
  /** Première minute en erreur. */
  debut: number;
  /** Nombre de minutes en erreur. */
  duree: number;
  /** Part des requêtes en erreur pendant l'incident (0,6 pour 60 %). */
  part: number;
  /** Nombre de minutes simulées. */
  horizon: number;
}

/** Incréments par minute (requêtes et erreurs) d'un incident à taux d'erreur constant. */
export function incrementsScenario(s: Scenario): { total: number[]; erreurs: number[] } {
  const total: number[] = [];
  const erreurs: number[] = [];
  for (let t = 0; t < s.horizon; t++) {
    total.push(s.debit);
    erreurs.push(t >= s.debut && t < s.debut + s.duree ? s.part * s.debit : 0);
  }
  return { total, erreurs };
}

/**
 * Développe la notation des séries de `promtool test rules` : « 0+300x75 » donne 76 valeurs
 * (0, 300, …, 22 500), « 6x67 » 68 fois 6, « 20e9-40e6x2 » 3 valeurs décroissantes.
 */
export function developperSerie(notation: string): number[] {
  const valeurs: number[] = [];
  for (const terme of notation.trim().split(/\s+/)) {
    const m = /^([-+]?[\d.]+(?:e[-+]?\d+)?)(?:([-+])([\d.]+(?:e[-+]?\d+)?))?x(\d+)$/i.exec(terme);
    if (!m) {
      valeurs.push(Number(terme));
      continue;
    }
    const depart = Number(m[1]);
    const pas = m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0;
    for (let i = 0; i <= Number(m[4]); i++) valeurs.push(depart + i * pas);
  }
  return valeurs;
}

/** Incréments minute par minute d'un compteur (le premier vaut 0). */
export function increments(compteur: number[]): number[] {
  return compteur.map((v, i) => (i === 0 ? 0 : v - compteur[i - 1]));
}

export interface RegleBudget {
  /** Objectif de disponibilité (SLO), par exemple 0,995. */
  objectif: number;
  /** Taux de consommation du budget qui déclenche l'alerte (14,4 : 2 % du budget en 1 h). */
  facteur: number;
  /** Fenêtre longue, en minutes. */
  longue: number;
  /** Fenêtre courte, en minutes. */
  courte: number;
  /** Clause `for`, en minutes. */
  pour: number;
}

/** Alerte de consommation rapide du livre (SLO de la validation de commande : 99,5 %). */
export const REGLE_COMMANDE: RegleBudget = { objectif: 0.995, facteur: 14.4, longue: 60, courte: 5, pour: 2 };

/** Seuil de taux d'erreur de la règle : facteur × budget (14,4 × 0,5 % = 7,2 %). */
export function seuilRegle(r: RegleBudget): number {
  return r.facteur * (1 - r.objectif);
}

export interface Simulation {
  tauxLong: number[];
  tauxCourt: number[];
  etats: EtatAlerte[];
}

/** Alerte multi-fenêtres : taux sur la fenêtre longue ET sur la fenêtre courte au-dessus du seuil. */
export function simulerBudget(erreurs: number[], total: number[], r: RegleBudget): Simulation {
  const seuil = seuilRegle(r);
  const tauxLong = total.map((_, t) => tauxSurFenetre(erreurs, total, t, r.longue));
  const tauxCourt = total.map((_, t) => tauxSurFenetre(erreurs, total, t, r.courte));
  const condition = tauxLong.map((l, t) => l > seuil && tauxCourt[t] > seuil);
  return { tauxLong, tauxCourt, etats: etatsAvecPour(condition, r.pour) };
}

/** Alerte naïve : taux d'erreur sur `fenetre` minutes au-dessus de `seuil`, pendant `pour` minutes. */
export function simulerSeuilSimple(
  erreurs: number[],
  total: number[],
  seuil: number,
  fenetre: number,
  pour: number,
): Simulation {
  const taux = total.map((_, t) => tauxSurFenetre(erreurs, total, t, fenetre));
  return { tauxLong: taux, tauxCourt: taux, etats: etatsAvecPour(taux.map((x) => x > seuil), pour) };
}

/** Première et dernière minute à l'état firing (null si l'alerte ne se déclenche jamais). */
export function periodeFiring(etats: EtatAlerte[]): { debut: number | null; fin: number | null } {
  const debut = etats.indexOf('firing');
  return { debut: debut < 0 ? null : debut, fin: debut < 0 ? null : etats.lastIndexOf('firing') };
}

/**
 * Délai approché entre le début des erreurs et le franchissement du seuil sur la fenêtre longue :
 * seuil × fenêtre ÷ part d'erreurs (7,2 % × 60 min ÷ 60 % = 7,2 min). Infini si la part
 * d'erreurs ne dépasse pas le seuil : l'alerte ne se déclenche jamais.
 */
export function delaiFranchissementMin(part: number, r: RegleBudget): number {
  const seuil = seuilRegle(r);
  return part > seuil ? (seuil * r.longue) / part : Infinity;
}

/** Heure « HH:MM » de la minute t, l'instant 0 étant à `origine` minutes après minuit. */
export function heureMinute(t: number, origine: number): string {
  const m = (((origine + t) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * Centile estimé depuis un histogramme cumulé, comme `histogram_quantile` de Prometheus :
 * interpolation linéaire dans la tranche qui contient le rang q × total. Les seaux sont triés par
 * borne croissante, le dernier étant +Inf (on renvoie alors la borne finie précédente).
 */
export function quantileHistogramme(q: number, seaux: { le: number; cumul: number }[]): number {
  const total = seaux[seaux.length - 1].cumul;
  const rang = q * total;
  let bornePrec = 0;
  let cumulPrec = 0;
  for (const s of seaux) {
    if (s.cumul >= rang) {
      if (!Number.isFinite(s.le)) return bornePrec;
      return bornePrec + ((rang - cumulPrec) / (s.cumul - cumulPrec)) * (s.le - bornePrec);
    }
    bornePrec = s.le;
    cumulPrec = s.cumul;
  }
  return bornePrec;
}

// ---------------------------------------------------------------------------
// Alertmanager : routage, inhibition, silences, regroupement (section 16.3.4)
// ---------------------------------------------------------------------------

export type Etiquettes = Record<string, string>;

export interface Selecteur {
  nom: string;
  op: '=' | '!=' | '=~' | '!~';
  valeur: string;
}

/** Une étiquette absente vaut la chaîne vide ; les expressions régulières sont ancrées. */
export function correspond(s: Selecteur, e: Etiquettes): boolean {
  const v = e[s.nom] ?? '';
  switch (s.op) {
    case '=':
      return v === s.valeur;
    case '!=':
      return v !== s.valeur;
    case '=~':
      return new RegExp(`^(?:${s.valeur})$`).test(v);
    case '!~':
      return !new RegExp(`^(?:${s.valeur})$`).test(v);
  }
}

export const toutCorrespond = (selecteurs: Selecteur[], e: Etiquettes) => selecteurs.every((s) => correspond(s, e));

export interface Route {
  selecteurs: Selecteur[];
  recepteur: string;
  groupePar: string[];
}

export interface ConfigAlertmanager {
  recepteurParDefaut: string;
  groupeParDefaut: string[];
  routes: Route[];
  inhibitions: { source: Selecteur[]; cible: Selecteur[]; egal: string[] }[];
}

const eq = (nom: string, valeur: string): Selecteur => ({ nom, op: '=', valeur });

/** La configuration alertmanager.yml du livre (vérifiée avec amtool 0.26 : check-config et routes test). */
export const CONFIG_BOUTIQUE: ConfigAlertmanager = {
  recepteurParDefaut: 'courriel-exploitation',
  groupeParDefaut: ['alertname', 'job'],
  routes: [
    { selecteurs: [eq('alertname', 'Watchdog')], recepteur: 'homme-mort', groupePar: ['alertname', 'job'] },
    { selecteurs: [eq('severity', 'critical')], recepteur: 'astreinte', groupePar: ['alertname', 'job'] },
    { selecteurs: [eq('severity', 'ticket')], recepteur: 'tickets', groupePar: ['alertname'] },
    { selecteurs: [eq('severity', 'none')], recepteur: 'nulle-part', groupePar: ['alertname', 'job'] },
  ],
  inhibitions: [
    {
      source: [eq('alertname', 'SiteInjoignableDepuisExterieur')],
      cible: [{ nom: 'alertname', op: '=~', valeur: 'CommandeLente|BudgetErreurConsommationLente' }],
      egal: [],
    },
    { source: [eq('severity', 'critical')], cible: [eq('severity', 'warning')], egal: ['alertname', 'instance'] },
  ],
};

/** Première route enfant qui correspond (pas de `continue`), sinon la route par défaut. */
export function router(e: Etiquettes, c: ConfigAlertmanager = CONFIG_BOUTIQUE): Route {
  return (
    c.routes.find((r) => toutCorrespond(r.selecteurs, e)) ?? {
      selecteurs: [],
      recepteur: c.recepteurParDefaut,
      groupePar: c.groupeParDefaut,
    }
  );
}

/** Alerte active qui inhibe `cible`, ou null. Une alerte ne s'inhibe pas elle-même. */
export function inhibePar(cible: Etiquettes, actives: Etiquettes[], c: ConfigAlertmanager = CONFIG_BOUTIQUE): Etiquettes | null {
  for (const regle of c.inhibitions) {
    if (!toutCorrespond(regle.cible, cible)) continue;
    const source = actives.find(
      (a) => a !== cible && toutCorrespond(regle.source, a) && regle.egal.every((n) => (a[n] ?? '') === (cible[n] ?? '')),
    );
    if (source) return source;
  }
  return null;
}

export type Statut = 'notifiee' | 'inhibee' | 'silencee';

export interface Traitement {
  alerte: Etiquettes;
  recepteur: string;
  statut: Statut;
  /** Alerte inhibitrice, ou numéro du silence. */
  cause?: string;
  /** Clé de regroupement (récepteur et valeurs des étiquettes de group_by). */
  groupe: string;
}

/** Ce qu'Alertmanager fait de chaque alerte active, avec des silences donnés par leurs sélecteurs. */
export function traiter(actives: Etiquettes[], silences: Selecteur[][], c: ConfigAlertmanager = CONFIG_BOUTIQUE): Traitement[] {
  return actives.map((alerte) => {
    const route = router(alerte, c);
    const groupe = `${route.recepteur} {${route.groupePar.map((n) => `${n}="${alerte[n] ?? ''}"`).join(', ')}}`;
    const source = inhibePar(alerte, actives, c);
    if (source) return { alerte, recepteur: route.recepteur, statut: 'inhibee', cause: source.alertname, groupe };
    const silence = silences.findIndex((s) => s.length > 0 && toutCorrespond(s, alerte));
    if (silence >= 0) return { alerte, recepteur: route.recepteur, statut: 'silencee', cause: `silence ${silence + 1}`, groupe };
    return { alerte, recepteur: route.recepteur, statut: 'notifiee', groupe };
  });
}

/** Nombre de notifications envoyées : une par groupe contenant au moins une alerte notifiée. */
export function nombreNotifications(traitements: Traitement[]): number {
  return new Set(traitements.filter((t) => t.statut === 'notifiee').map((t) => t.groupe)).size;
}

// ---------------------------------------------------------------------------
// Détection : seuil fixe et écart à la médiane (section 16.5)
// ---------------------------------------------------------------------------

export interface Point {
  /** « AAAA-MM-JJTHH ». */
  horodatage: string;
  valeur: number;
}

export function mediane(v: number[]): number {
  if (v.length === 0) return NaN;
  const t = [...v].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}

/** Écart absolu médian normalisé (× 1,4826, comparable à un écart-type pour une loi normale). */
export function madNormalise(v: number[]): number {
  const med = mediane(v);
  return mediane(v.map((x) => Math.abs(x - med))) * 1.4826;
}

export interface Ecart extends Point {
  index: number;
  mediane: number;
  score: number;
}

/**
 * Transcription du script ecart_median.py du livre : chaque valeur est comparée aux `jours`
 * précédents à la même heure ; score = (valeur − médiane) ÷ max(MAD, 5 % de la médiane, 1).
 * Pas de verdict avec moins de `minimum` jours d'historique.
 */
export function ecartsMedian(serie: Point[], seuil = 4, jours = 7, minimum = 5): Ecart[] {
  const historique = new Map<string, number[]>();
  const signales: Ecart[] = [];
  serie.forEach((p, index) => {
    const heure = p.horodatage.slice(11, 13);
    const tout = historique.get(heure) ?? [];
    const passe = tout.slice(-jours);
    if (passe.length >= minimum) {
      const med = mediane(passe);
      const mad = Math.max(madNormalise(passe), 0.05 * med, 1);
      const score = (p.valeur - med) / mad;
      if (Math.abs(score) >= seuil) signales.push({ ...p, index, mediane: med, score });
    }
    tout.push(p.valeur);
    historique.set(heure, tout);
  });
  return signales;
}

/** Points hors de l'intervalle [bas, haut]. */
export function horsSeuilFixe(serie: Point[], bas: number, haut: number): (Point & { index: number })[] {
  return serie.map((p, index) => ({ ...p, index })).filter((p) => p.valeur < bas || p.valeur > haut);
}

/** Profil horaire moyen du jeu d'essai : creux la nuit, pic l'après-midi. */
export const PROFIL_HORAIRE = [
  210, 160, 125, 108, 103, 118, 180, 290, 430, 560, 650, 720,
  760, 840, 930, 950, 900, 820, 700, 580, 470, 380, 310, 250,
];

/** Générateur pseudo-aléatoire déterministe (mulberry32) : le jeu d'essai est le même partout. */
function aleatoire(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ANOMALIE_ROBOT = { horodatage: '2026-02-15T03', valeur: 420 };
export const ANOMALIE_PANNE = { horodatage: '2026-02-16T14', valeur: 410 };

/**
 * 15 jours de trafic horaire (requêtes par heure), du 2 au 16 février 2026, bruit de ± 8 %,
 * avec deux anomalies : un robot à 3 h le 15, une panne qui divise le trafic par deux à 14 h le 16.
 */
export function traficEssai(): Point[] {
  const alea = aleatoire(16);
  const serie: Point[] = [];
  for (let jour = 2; jour <= 16; jour++) {
    for (let h = 0; h < 24; h++) {
      const horodatage = `2026-02-${String(jour).padStart(2, '0')}T${String(h).padStart(2, '0')}`;
      let valeur = Math.round(PROFIL_HORAIRE[h] * (1 + (alea() * 2 - 1) * 0.08));
      if (horodatage === ANOMALIE_ROBOT.horodatage) valeur = ANOMALIE_ROBOT.valeur;
      if (horodatage === ANOMALIE_PANNE.horodatage) valeur = ANOMALIE_PANNE.valeur;
      serie.push({ horodatage, valeur });
    }
  }
  return serie;
}

/** Codage cyclique d'une heure (0 à 24) : sinus et cosinus, pour que 23 h et 0 h soient voisines. */
export function heureCyclique(h: number): [number, number] {
  return [Math.sin((2 * Math.PI * h) / 24), Math.cos((2 * Math.PI * h) / 24)];
}

export function distance(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
