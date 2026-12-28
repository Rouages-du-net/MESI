// Calculs de sauvegarde, de rétention et d'objectifs de reprise (partie III du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/sauvegarde.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions :
// - volumes en gigaoctets (Go), débits en mégaoctets par seconde (Mo/s), 1 Go = 1 000 Mo ;
// - durées en heures.

// ---------------------------------------------------------------------------
// Types de sauvegarde (chapitre 9)
// ---------------------------------------------------------------------------

export type TypeSauvegarde = 'complete' | 'incrementale' | 'differentielle';

export interface BilanType {
  type: TypeSauvegarde;
  /** Volume copié le jour `jour` (0 = jour de la complète). */
  copieLeJour: number;
  /** Volume stocké pour le cycle entier, du jour 0 au jour `jour` inclus. */
  stockeCycle: number;
  /** Nombre de jeux de sauvegarde à relire pour restaurer l'état du jour `jour`. */
  jeuxARestaurer: number;
  /** Volume à relire pour cette restauration. */
  volumeARestaurer: number;
}

/**
 * Bilan d'un cycle « une complète, puis une sauvegarde par jour » au jour `jour`.
 *
 * Hypothèse de pire cas : chaque jour modifie `changementJour` Go de données **différentes**
 * de la veille. La différentielle du jour k copie alors k × changementJour ; si ce sont
 * toujours les mêmes fichiers qui changent, elle reste proche de changementJour.
 */
export function bilanType(
  type: TypeSauvegarde,
  volume: number,
  changementJour: number,
  jour: number,
): BilanType {
  if (volume <= 0 || changementJour < 0 || jour < 0 || !Number.isInteger(jour)) {
    throw new RangeError('Volume positif, changement positif ou nul, jour entier positif ou nul.');
  }
  const c = Math.min(changementJour, volume);
  const differentielle = (k: number) => Math.min(k * c, volume);
  switch (type) {
    case 'complete':
      return {
        type,
        copieLeJour: volume,
        stockeCycle: (jour + 1) * volume,
        jeuxARestaurer: 1,
        volumeARestaurer: volume,
      };
    case 'incrementale':
      return {
        type,
        copieLeJour: jour === 0 ? volume : c,
        stockeCycle: volume + jour * c,
        jeuxARestaurer: jour + 1,
        volumeARestaurer: volume + jour * c,
      };
    case 'differentielle': {
      let stocke = volume;
      for (let k = 1; k <= jour; k++) stocke += differentielle(k);
      return {
        type,
        copieLeJour: jour === 0 ? volume : differentielle(jour),
        stockeCycle: stocke,
        jeuxARestaurer: jour === 0 ? 1 : 2,
        volumeARestaurer: volume + (jour === 0 ? 0 : differentielle(jour)),
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Rétention « grand-père, père, fils » (chapitre 9)
// ---------------------------------------------------------------------------

export interface PolitiqueRetention {
  quotidiennes: number;
  hebdomadaires: number;
  mensuelles: number;
  annuelles?: number;
}

/** Nombre de points d'un schéma GFS classique, où chaque niveau a ses propres supports. */
export function pointsGfsClassique(p: PolitiqueRetention): number {
  return p.quotidiennes + p.hebdomadaires + p.mensuelles + (p.annuelles ?? 0);
}

/** Semaine ISO 8601 d'une date (UTC) : année × 100 + numéro de semaine, comme restic. */
export function semaineIso(d: Date): number {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const jour = t.getUTCDay() || 7; // lundi = 1, dimanche = 7
  t.setUTCDate(t.getUTCDate() + 4 - jour); // le jeudi de la même semaine
  const annee = t.getUTCFullYear();
  const debut = Date.UTC(annee, 0, 1);
  const numero = Math.ceil(((t.getTime() - debut) / 86400000 + 1) / 7);
  return annee * 100 + numero;
}

const cleJour = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
const cleMois = (d: Date) => d.getUTCFullYear() * 100 + d.getUTCMonth() + 1;
const cleAnnee = (d: Date) => d.getUTCFullYear();

export interface PointConserve {
  date: Date;
  /** Règles qui conservent ce point : 'jour', 'semaine', 'mois', 'annee'. */
  raisons: string[];
}

/**
 * Applique une politique de rétention à une liste d'instantanés, comme `restic forget`
 * avec --keep-daily, --keep-weekly, --keep-monthly et --keep-yearly : pour chaque règle, on
 * parcourt les instantanés du plus récent au plus ancien et on garde le plus récent de chaque
 * jour (semaine ISO, mois, année), jusqu'à épuisement du compteur. Un instantané gardé par une
 * règle au moins est conservé. Dates en UTC.
 */
export function appliquerRetention(instantanes: Date[], p: PolitiqueRetention): PointConserve[] {
  const regles = [
    { nom: 'jour', cle: cleJour, reste: p.quotidiennes },
    { nom: 'semaine', cle: semaineIso, reste: p.hebdomadaires },
    { nom: 'mois', cle: cleMois, reste: p.mensuelles },
    { nom: 'annee', cle: cleAnnee, reste: p.annuelles ?? 0 },
  ].map((r) => ({ ...r, derniere: NaN }));
  const tries = [...instantanes].sort((a, b) => b.getTime() - a.getTime());
  const gardes: PointConserve[] = [];
  for (const d of tries) {
    const raisons: string[] = [];
    for (const r of regles) {
      if (r.reste <= 0) continue;
      const cle = r.cle(d);
      if (cle !== r.derniere) {
        r.derniere = cle;
        r.reste--;
        raisons.push(r.nom);
      }
    }
    if (raisons.length) gardes.push({ date: d, raisons });
  }
  return gardes;
}

/** Une sauvegarde par jour à heure fixe, `jours` jours jusqu'à `fin` inclus. */
export function sauvegardesQuotidiennes(fin: Date, jours: number): Date[] {
  return Array.from({ length: jours }, (_, i) => new Date(fin.getTime() - i * 86400000));
}

// ---------------------------------------------------------------------------
// Objectifs de reprise : ce que l'on tient vraiment (chapitre 10)
// ---------------------------------------------------------------------------

/** Débit utile d'un lien réseau : 1 Gbit/s = 125 Mo/s, dont environ 80 % utiles. */
export function debitReseauMoS(gbitParS: number, efficacite = 0.8): number {
  return ((gbitParS * 1000) / 8) * efficacite;
}

/** Durée (h) de copie de `volumeGo` Go à `debitMoS` Mo/s. */
export function dureeTransfertH(volumeGo: number, debitMoS: number): number {
  if (debitMoS <= 0) return Infinity;
  return (volumeGo * 1000) / debitMoS / 3600;
}

/**
 * Perte de données au pire (h) : le sinistre survient juste avant que la sauvegarde suivante
 * soit terminée et copiée là où elle survivra au sinistre.
 */
export function perteMaxH(intervalleH: number, dureeSauvegardeH: number, delaiCopieH = 0): number {
  return intervalleH + dureeSauvegardeH + delaiCopieH;
}

export interface EtapeReprise {
  nom: string;
  heures: number;
}

export interface ParametresReprise {
  detectionH: number;
  decisionH: number;
  preparationH: number;
  volumeGo: number;
  debitMoS: number;
  /** Remise en service des données après la copie (rechargement d'un export, rejeu…). */
  rechargementH: number;
  verificationH: number;
}

/** Étapes d'une reprise et leur durée ; la copie se déduit du volume et du débit. */
export function etapesReprise(p: ParametresReprise): EtapeReprise[] {
  return [
    { nom: 'Détection', heures: p.detectionH },
    { nom: 'Décision', heures: p.decisionH },
    { nom: "Préparation de l'infrastructure", heures: p.preparationH },
    { nom: 'Copie des données', heures: dureeTransfertH(p.volumeGo, p.debitMoS) },
    { nom: 'Rechargement des données', heures: p.rechargementH },
    { nom: 'Vérification et bascule', heures: p.verificationH },
  ];
}

export function totalH(etapes: EtapeReprise[]): number {
  return etapes.reduce((s, e) => s + e.heures, 0);
}

/** Heures et minutes lisibles : 10,6 h → « 10 h 36 min » ; 0,5 h → « 30 min ». */
export function formatHeures(h: number): string {
  if (!Number.isFinite(h)) return '∞';
  const m = Math.round(h * 60);
  if (m < 60) return `${m} min`;
  const j = Math.floor(m / 1440);
  if (j >= 2) {
    const hr = Math.round((m - j * 1440) / 60);
    return hr ? `${j} j ${hr} h` : `${j} j`;
  }
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${hh} h ${String(mm).padStart(2, '0')} min` : `${hh} h`;
}

// ---------------------------------------------------------------------------
// Règle 3-2-1-1-0 (chapitre 9)
// ---------------------------------------------------------------------------

export interface Copie {
  nom: string;
  /** Technologie de stockage : deux copies sur la même technologie comptent pour un support. */
  support: string;
  /** Lieu : deux copies dans le même lieu ne protègent pas du sinistre de site. */
  lieu: string;
  /** Déconnectée du réseau ou impossible à modifier ou supprimer avant une date. */
  /** Débranchée ou éjectée : aucun compte ne peut l'atteindre. */
  horsLigne?: boolean;
  /** Verrouillée contre l'effacement, mais administrée par des comptes. */
  immuable: boolean;
  /** Effacement ou chiffrement possible avec les comptes de la production ou de l'annuaire. */
  memesComptesQueProduction: boolean;
  /** Restauration vérifiée sans erreur lors du dernier contrôle. */
  verifiee: boolean;
  /** Est-ce la production elle-même ? */
  production?: boolean;
}

export interface CritereRegle {
  code: '3' | '2' | '1' | '1bis' | '0';
  libelle: string;
  respecte: boolean;
  detail: string;
}

/** Évalue une liste de copies (production comprise) au regard de la règle 3-2-1-1-0. */
export function evaluer32110(copies: Copie[]): CritereRegle[] {
  const prod = copies.find((c) => c.production);
  const sauvegardes = copies.filter((c) => !c.production);
  const supports = new Set(copies.map((c) => c.support));
  const horsSite = prod ? sauvegardes.filter((c) => c.lieu !== prod.lieu) : [];
  const protegees = sauvegardes.filter((c) => c.horsLigne || (c.immuable && !c.memesComptesQueProduction));
  const nonVerifiees = sauvegardes.filter((c) => !c.verifiee);
  return [
    {
      code: '3',
      libelle: '3 copies des données (la production et deux sauvegardes)',
      respecte: copies.length >= 3 && !!prod,
      detail: `${copies.length} copie(s), dont ${sauvegardes.length} sauvegarde(s).`,
    },
    {
      code: '2',
      libelle: '2 supports ou technologies différents',
      respecte: supports.size >= 2,
      detail: `Supports : ${[...supports].join(', ') || 'aucun'}.`,
    },
    {
      code: '1',
      libelle: '1 copie hors site',
      respecte: horsSite.length >= 1,
      detail: horsSite.length
        ? `Hors site : ${horsSite.map((c) => c.nom).join(', ')}.`
        : 'Toutes les copies sont dans le même lieu que la production.',
    },
    {
      code: '1bis',
      libelle: '1 copie hors ligne ou immuable, hors de portée des comptes de la production',
      respecte: protegees.length >= 1,
      detail: protegees.length
        ? `Protégée : ${protegees.map((c) => c.nom).join(', ')}.`
        : 'Un attaquant qui détient les comptes de la production peut effacer ou chiffrer toutes les copies.',
    },
    {
      code: '0',
      libelle: '0 erreur à la vérification des sauvegardes',
      respecte: sauvegardes.length > 0 && nonVerifiees.length === 0,
      detail: nonVerifiees.length
        ? `Non vérifiée : ${nonVerifiees.map((c) => c.nom).join(', ')}.`
        : sauvegardes.length
          ? 'Toutes les sauvegardes ont été restaurées avec succès au dernier contrôle.'
          : 'Aucune sauvegarde.',
    },
  ];
}

// ---------------------------------------------------------------------------
// Alertes de supervision des sauvegardes (chapitre 11)
// ---------------------------------------------------------------------------

export type EtatNuit = 'ok' | 'echec' | 'absente';

export interface AlertesNuit {
  /** L'alerte « échec » se déclenche le matin d'une nuit en échec. */
  alerteEchec: boolean;
  /** L'alerte « pas de sauvegarde réussie depuis plus de `seuilH` heures » est active. */
  alerteFraicheur: boolean;
  /** Heures écoulées depuis la dernière sauvegarde réussie, au matin (NaN si aucune). */
  ageDerniereReussieH: number;
}

/**
 * Pour une suite de nuits (sauvegarde à heure fixe, contrôle 8 h plus tard), indique quelles
 * alertes voit l'équipe chaque matin. Une nuit « absente » n'envoie rien : le travail ne s'est
 * pas exécuté. Avant la première nuit, on suppose une sauvegarde réussie la veille.
 */
export function alertesSauvegarde(nuits: EtatNuit[], seuilH = 26, delaiControleH = 8): AlertesNuit[] {
  let derniere = -1; // indice de la dernière nuit réussie (-1 : la veille du premier jour)
  return nuits.map((etat, i) => {
    if (etat === 'ok') derniere = i;
    const age = (i - derniere) * 24 + delaiControleH;
    return { alerteEchec: etat === 'echec', alerteFraicheur: age > seuilH, ageDerniereReussieH: age };
  });
}
