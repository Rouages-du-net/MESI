// Calculs du chapitre 15 : centraliser les journaux et les traces.
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/centralisation.test.ts (npm test). Toute valeur chiffrée citée dans une
// page doit pouvoir être recalculée ici.
//
// Conventions : volumes en gigaoctets (Go), 1 To = 1 000 Go ; durées de conservation en jours.

// ---------------------------------------------------------------------------
// Dimensionner le stockage des journaux (section 15.3)
// ---------------------------------------------------------------------------

export interface CategorieJournaux {
  nom: string;
  /** Nombre de machines (ou de sources) de cette catégorie. */
  sources: number;
  /** Volume brut produit par chaque source, en Go par jour. */
  goParJourParSource: number;
  /** Durée de conservation, en jours. */
  conservationJours: number;
}

export interface ParametresStockage {
  /** Rapport entre volume indexé (copie primaire) et volume brut, à mesurer. */
  rapportIndexeBrut: number;
  /** Nombre de répliques de chaque fragment (1 = une copie en plus de la primaire). */
  repliques: number;
  /** Taux de remplissage maximal visé des disques (0,75 = 25 % de marge). */
  remplissageMax: number;
}

export interface BilanCategorie {
  nom: string;
  brutParJour: number;
  stockageGo: number;
}

export interface BilanStockage {
  categories: BilanCategorie[];
  brutParJour: number;
  /** Stockage occupé par les données (copies comprises), en Go. */
  stockageGo: number;
  /** Disque à prévoir pour rester sous le taux de remplissage visé, en Go. */
  disqueGo: number;
}

/**
 * stockage = volume brut par jour × rapport indexé/brut × (1 + répliques) × conservation,
 * par catégorie ; le disque à prévoir divise le total par le taux de remplissage visé.
 */
export function dimensionnerStockage(categories: CategorieJournaux[], p: ParametresStockage): BilanStockage {
  if (p.rapportIndexeBrut <= 0 || p.repliques < 0 || p.remplissageMax <= 0 || p.remplissageMax > 1) {
    throw new RangeError('Rapport positif, répliques positives ou nulles, remplissage entre 0 et 1.');
  }
  const bilans = categories.map((c) => {
    const brut = c.sources * c.goParJourParSource;
    return {
      nom: c.nom,
      brutParJour: brut,
      stockageGo: brut * p.rapportIndexeBrut * (1 + p.repliques) * c.conservationJours,
    };
  });
  const stockageGo = bilans.reduce((s, b) => s + b.stockageGo, 0);
  return {
    categories: bilans,
    brutParJour: bilans.reduce((s, b) => s + b.brutParJour, 0),
    stockageGo,
    disqueGo: stockageGo / p.remplissageMax,
  };
}

/** Seuils de disque d'Elasticsearch (« watermarks »), réglages par défaut. */
export const SEUILS_DISQUE_ELASTICSEARCH = [
  { remplissage: 0.85, effet: 'plus de nouveaux fragments alloués au nœud' },
  { remplissage: 0.9, effet: 'déplacement de fragments vers d’autres nœuds' },
  { remplissage: 0.95, effet: 'index passés en lecture seule' },
];

// ---------------------------------------------------------------------------
// Cardinalité des étiquettes Loki (section 15.5)
// ---------------------------------------------------------------------------

export interface Etiquette {
  nom: string;
  /** Nombre de valeurs distinctes observées sur la période. */
  valeurs: number;
}

/**
 * Nombre maximal de flux créés par un jeu d'étiquettes : le produit des nombres de valeurs.
 * C'est un majorant : toutes les combinaisons n'existent pas forcément.
 */
export function fluxMaximum(etiquettes: Etiquette[]): number {
  return etiquettes.reduce((p, e) => p * Math.max(1, e.valeurs), 1);
}

export type VerdictCardinalite = 'sain' | 'a-surveiller' | 'dangereux';

/**
 * Ordre de grandeur indicatif, à adapter à l'installation : quelques milliers de flux actifs
 * restent confortables ; au-delà de cent mille, on dégrade l'ingestion et les requêtes.
 */
export function verdictCardinalite(flux: number): VerdictCardinalite {
  if (flux <= 10_000) return 'sain';
  if (flux <= 100_000) return 'a-surveiller';
  return 'dangereux';
}

// ---------------------------------------------------------------------------
// En-tête W3C traceparent (section 15.7)
// ---------------------------------------------------------------------------

export interface Traceparent {
  version: string;
  traceId: string;
  parentId: string;
  options: number;
  /** Bit 01 : la trace est échantillonnée (enregistrée). */
  echantillonnee: boolean;
  /** Bit 02 (niveau 2 de la spécification, à l'état de projet) : identifiant tiré au hasard. */
  aleatoire: boolean;
}

/** Analyse un en-tête traceparent de version 00 ; renvoie une erreur lisible sinon. */
export function lireTraceparent(entete: string): Traceparent | { erreur: string } {
  const v = entete.trim().toLowerCase();
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(v);
  if (!m) {
    return {
      erreur:
        'Format attendu : version (2 hexa) - identifiant de trace (32 hexa) - identifiant de la portée appelante (16 hexa) - options (2 hexa), séparés par des tirets.',
    };
  }
  const [, version, traceId, parentId, opt] = m;
  if (version === 'ff') return { erreur: 'La version ff est interdite par la spécification.' };
  if (/^0+$/.test(traceId)) return { erreur: 'Un identifiant de trace entièrement nul est invalide.' };
  if (/^0+$/.test(parentId)) return { erreur: 'Un identifiant de portée entièrement nul est invalide.' };
  const options = parseInt(opt, 16);
  return { version, traceId, parentId, options, echantillonnee: (options & 1) === 1, aleatoire: (options & 2) === 2 };
}

// ---------------------------------------------------------------------------
// Échantillonnage des traces (section 15.7.3)
// ---------------------------------------------------------------------------

export interface ParametresEchantillonnage {
  requetesParSeconde: number;
  /** Part des requêtes en erreur (0,001 = 0,1 %). */
  tauxErreur: number;
  /** Part des traces gardées (en tête), ou des traces sans erreur gardées (en queue). */
  taux: number;
  /** Nombre moyen de portées par trace. */
  porteesParTrace: number;
}

export interface BilanEchantillonnage {
  tracesParJour: number;
  erreursParJour: number;
  /** En tête : traces gardées, erreurs gardées (en moyenne). */
  tete: { traces: number; erreurs: number; portees: number };
  /** En queue : toutes les erreurs, plus la fraction des autres. */
  queue: { traces: number; erreurs: number; portees: number };
}

export function bilanEchantillonnage(p: ParametresEchantillonnage): BilanEchantillonnage {
  const traces = p.requetesParSeconde * 86400;
  const erreurs = traces * p.tauxErreur;
  const teteTraces = traces * p.taux;
  const queueTraces = erreurs + (traces - erreurs) * p.taux;
  return {
    tracesParJour: traces,
    erreursParJour: erreurs,
    tete: { traces: teteTraces, erreurs: erreurs * p.taux, portees: teteTraces * p.porteesParTrace },
    queue: { traces: queueTraces, erreurs, portees: queueTraces * p.porteesParTrace },
  };
}

/** Probabilité de garder au moins une trace parmi n erreurs, avec un échantillonnage en tête au taux p. */
export function probabiliteAuMoinsUne(n: number, taux: number): number {
  return 1 - Math.pow(1 - taux, n);
}
