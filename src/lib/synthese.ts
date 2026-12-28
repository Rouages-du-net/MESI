// Calculs du chapitre 32 : exercices de synthèse (partie VIII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// et sont vérifiées par tests/synthese.test.ts (npm test). Toute valeur chiffrée citée dans les
// pages du chapitre doit pouvoir être recalculée ici ou dans les bibliothèques réutilisées
// (dispo.ts, sauvegarde.ts, supervision.ts).
//
// Conventions :
// - une disponibilité est un ratio entre 0 et 1 ;
// - les durées sont en heures ; l'année compte 365 jours (8 760 h), comme dans dispo.ts ;
// - les volumes sont en unités décimales (1 Go = 10⁹ octets, 1 To = 1 000 Go), les débits en
//   bits par seconde (1 Mbit/s = 10⁶ bit/s).

import { HEURES_ANNEE, indisponibiliteAutoriseeMinutes } from './dispo.ts';

// ---------------------------------------------------------------------------
// Questionnaire de révision (sections 32.1 et 32.2)
// ---------------------------------------------------------------------------

export type Partie = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';

export const PARTIES: { id: Partie; titre: string }[] = [
  { id: 'I', titre: 'Fondamentaux' },
  { id: 'II', titre: 'Opérations de maintenance' },
  { id: 'III', titre: 'Sauvegarde et continuité' },
  { id: 'IV', titre: 'Supervision et journaux' },
  { id: 'V', titre: 'Gestion des incidents' },
  { id: 'VI', titre: 'Disponibilité et résilience' },
  { id: 'VII', titre: 'Conformité et accessibilité' },
  { id: 'VIII', titre: 'Cas pratiques' },
];

export interface QuestionBilan {
  numero: number;
  partie: Partie;
  /** Chapitres du livre à relire en cas d'erreur (colonne « Chapitre » du corrigé). */
  chapitres: number[];
}

/** Les trente questions du questionnaire et les chapitres de leur corrigé. */
export const QUESTIONS: QuestionBilan[] = [
  { numero: 1, partie: 'I', chapitres: [2] },
  { numero: 2, partie: 'I', chapitres: [2] },
  { numero: 3, partie: 'I', chapitres: [4, 24] },
  { numero: 4, partie: 'I', chapitres: [3, 17] },
  { numero: 5, partie: 'II', chapitres: [7] },
  { numero: 6, partie: 'II', chapitres: [8] },
  { numero: 7, partie: 'II', chapitres: [7] },
  { numero: 8, partie: 'III', chapitres: [9] },
  { numero: 9, partie: 'III', chapitres: [10] },
  { numero: 10, partie: 'III', chapitres: [9, 10, 21] },
  { numero: 11, partie: 'III', chapitres: [12, 22] },
  { numero: 12, partie: 'IV', chapitres: [13, 24] },
  { numero: 13, partie: 'IV', chapitres: [14] },
  { numero: 14, partie: 'IV', chapitres: [11, 13, 16] },
  { numero: 15, partie: 'IV', chapitres: [13] },
  { numero: 16, partie: 'V', chapitres: [18] },
  { numero: 17, partie: 'V', chapitres: [17, 25] },
  { numero: 18, partie: 'V', chapitres: [17, 24] },
  { numero: 19, partie: 'V', chapitres: [20] },
  { numero: 20, partie: 'VI', chapitres: [21] },
  { numero: 21, partie: 'VI', chapitres: [16, 24] },
  { numero: 22, partie: 'VI', chapitres: [12, 22] },
  { numero: 23, partie: 'VI', chapitres: [24] },
  { numero: 24, partie: 'VII', chapitres: [25, 30] },
  { numero: 25, partie: 'VII', chapitres: [26, 29] },
  { numero: 26, partie: 'VII', chapitres: [27, 30] },
  { numero: 27, partie: 'VII', chapitres: [14, 28] },
  { numero: 28, partie: 'VIII', chapitres: [27, 31] },
  { numero: 29, partie: 'VIII', chapitres: [31] },
  { numero: 30, partie: 'VIII', chapitres: [12, 31] },
];

/**
 * Première page de chaque chapitre du cours.
 */
export const PAGES_CHAPITRES: Record<number, { titre: string; lien: string }> = {
  1: { titre: 'Introduction à la maintenance', lien: '/01-fondamentaux/01-introduction/01-definition/' },
  2: { titre: 'Types de maintenance', lien: '/01-fondamentaux/02-types-de-maintenance/01-deux-normes/' },
  3: { titre: 'Organisation et documentation', lien: '/01-fondamentaux/03-organisation-et-documentation/01-qui-fait-quoi/' },
  4: { titre: 'Indicateurs et engagements de service', lien: '/01-fondamentaux/04-indicateurs-et-sla/01-le-contrat-de-service/' },
  5: { titre: 'Maintenance préventive', lien: '/02-operations-de-maintenance/05-maintenance-preventive/01-agir-avant/' },
  6: { titre: 'Maintenance corrective', lien: '/02-operations-de-maintenance/06-maintenance-corrective/01-deux-temps/' },
  7: { titre: 'Changements et configurations', lien: '/02-operations-de-maintenance/07-changements-et-configurations/01-changer-sans-casser/' },
  8: { titre: 'Gestion des correctifs', lien: '/02-operations-de-maintenance/08-correctifs/01-pourquoi-corriger-vite/' },
  9: { titre: 'Stratégies de sauvegarde', lien: '/03-sauvegarde-continuite/09-strategies-de-sauvegarde/01-contre-quoi-se-proteger/' },
  10: { titre: 'Objectifs de reprise', lien: '/03-sauvegarde-continuite/10-objectifs-de-reprise/01-rpo-rto-et-analyse-d-impact/' },
  11: { titre: 'Tests de restauration', lien: '/03-sauvegarde-continuite/11-tests-de-restauration/01-pourquoi-les-restaurations-echouent/' },
  12: { titre: 'Plans de continuité et de reprise', lien: '/03-sauvegarde-continuite/12-plans-de-continuite-et-de-reprise/01-vocabulaire-et-demarche/' },
  13: { titre: 'Superviser', lien: '/04-supervision-journalisation/13-superviser/01-superviser-et-observer/' },
  14: { titre: 'Journalisation', lien: '/04-supervision-journalisation/14-journalisation/01-evenements-et-syslog/' },
  15: { titre: 'Centraliser journaux et traces', lien: '/04-supervision-journalisation/15-centraliser-journaux-et-traces/01-pourquoi-et-architecture/' },
  16: { titre: 'Analyser, alerter, détecter', lien: '/04-supervision-journalisation/16-analyser-alerter-detecter/01-ligne-de-commande/' },
  17: { titre: "Cycle de vie d'un incident", lien: '/05-gestion-incidents/17-cycle-de-vie-incident/01-vocabulaire/' },
  18: { titre: 'Classification et priorisation', lien: '/05-gestion-incidents/18-classification-priorisation/01-categoriser/' },
  19: { titre: 'Communication', lien: '/05-gestion-incidents/19-communication/01-principes-et-publics/' },
  20: { titre: "Retours d'expérience", lien: '/05-gestion-incidents/20-retours-experience/01-culture-sans-reproche/' },
  21: { titre: 'Architectures haute disponibilité', lien: '/06-disponibilite-resilience/21-architectures-haute-disponibilite/01-points-de-defaillance/' },
  22: { titre: 'Redondance et bascule', lien: '/06-disponibilite-resilience/22-redondance-et-bascule/01-niveaux-de-redondance/' },
  23: { titre: 'Tests de résilience', lien: '/06-disponibilite-resilience/23-tests-de-resilience/01-principes/' },
  24: { titre: 'Mesurer la disponibilité', lien: '/06-disponibilite-resilience/24-mesurer-la-disponibilite/01-que-mesurer/' },
  25: { titre: 'RGPD et exploitation', lien: '/07-conformite-accessibilite/25-rgpd-et-exploitation/01-donnees-et-principes/' },
  26: { titre: 'Accessibilité numérique', lien: '/07-conformite-accessibilite/26-accessibilite-numerique/01-l-exploitant-est-concerne/' },
  27: { titre: 'Normes et réglementations', lien: '/07-conformite-accessibilite/27-normes-certifications-reglementations/01-loi-contrat-ou-choix/' },
  28: { titre: 'Traçabilité et audit', lien: '/07-conformite-accessibilite/28-tracabilite-et-audit/01-la-piste-d-audit/' },
  29: { titre: 'PME de commerce en ligne', lien: '/08-cas-pratiques/29-pme-commerce-en-ligne/01-contexte-et-diagnostic/' },
  30: { titre: 'Éditeur SaaS de santé', lien: '/08-cas-pratiques/30-editeur-saas-sante/01-contexte-et-diagnostic/' },
  31: { titre: 'Banque en ligne', lien: '/08-cas-pratiques/31-banque-en-ligne/01-contexte-et-diagnostic/' },
};

/** Lien vers la première page d'un chapitre, ou null s'il n'est pas encore adapté. */
export function lienChapitre(n: number): string | null {
  return PAGES_CHAPITRES[n]?.lien ?? null;
}

export type NiveauBareme = 'acquis' | 'relire' | 'reprendre';

/** Barème indicatif du livre : 26 ou plus, de 20 à 25, moins de 20 (sur 30). */
export function bareme(bonnes: number): { niveau: NiveauBareme; conseil: string } {
  if (bonnes >= 26) return { niveau: 'acquis', conseil: 'Les notions sont acquises.' };
  if (bonnes >= 20)
    return { niveau: 'relire', conseil: 'Relisez les chapitres des questions manquées.' };
  return {
    niveau: 'reprendre',
    conseil: 'Reprenez les synthèses de fin de partie avant de refaire le questionnaire.',
  };
}

/** Chapitres à relire, sans doublon et dans l'ordre, pour une liste de questions manquées. */
export function chapitresARevoir(manquees: readonly number[]): number[] {
  const ch = new Set<number>();
  for (const q of QUESTIONS) if (manquees.includes(q.numero)) q.chapitres.forEach((c) => ch.add(c));
  return [...ch].sort((a, b) => a - b);
}

/** Bonnes réponses par partie, à partir des questions manquées. */
export function scoreParPartie(manquees: readonly number[]): { partie: Partie; bonnes: number; total: number }[] {
  return PARTIES.map(({ id }) => {
    const qs = QUESTIONS.filter((q) => q.partie === id);
    return { partie: id, total: qs.length, bonnes: qs.filter((q) => !manquees.includes(q.numero)).length };
  });
}

// ---------------------------------------------------------------------------
// Grille gravité × probabilité (chapitre 7), reprise en A2
// ---------------------------------------------------------------------------

export type Echelon = 'faible' | 'moyenne' | 'elevee';
export type NiveauRisque = 'faible' | 'moyen' | 'eleve';

const GRILLE: Record<Echelon, Record<Echelon, NiveauRisque>> = {
  // GRILLE[gravité][probabilité]
  elevee: { faible: 'moyen', moyenne: 'eleve', elevee: 'eleve' },
  moyenne: { faible: 'faible', moyenne: 'moyen', elevee: 'eleve' },
  faible: { faible: 'faible', moyenne: 'faible', elevee: 'moyen' },
};

export function niveauRisque(gravite: Echelon, probabilite: Echelon): NiveauRisque {
  return GRILLE[gravite][probabilite];
}

// ---------------------------------------------------------------------------
// Exercice intégral « Savoirs en ligne » (sections 32.3 et 32.4)
// ---------------------------------------------------------------------------

/** Données de l'énoncé et hypothèses du corrigé. */
export const SAVOIRS = {
  abonnes: 50_000,
  prixAnnuel: 50,
  chiffreAffaires: 2_500_000,
  dispoMesuree: 0.962,
  mttrH: 4.5,
  objectif: 0.995,
  coutPlan: 60_000,
  heuresVideoParMois: 4,
  debitVideoMbits: 1.5,
  /** Arrondi du corrigé : 0,675 Go/h arrondi à 0,7 Go/h. */
  goParHeureArrondi: 0.7,
} as const;

/** Heures d'indisponibilité sur une période, pour une disponibilité donnée. */
export function heuresIndisponibilite(dispo: number, heures = HEURES_ANNEE): number {
  return indisponibiliteAutoriseeMinutes(dispo, heures) / 60;
}

/** Nombre d'incidents qui explique une indisponibilité, à durée moyenne de rétablissement donnée. */
export function nombreIncidents(heuresIndispo: number, mttrH: number): number {
  if (mttrH <= 0) throw new RangeError('Le temps moyen de rétablissement doit être positif.');
  return heuresIndispo / mttrH;
}

export interface PosteCout {
  libelle: string;
  euros: number;
}

/** Les postes du coût d'une heure d'indisponibilité du corrigé (A3), arrondis comme le livre. */
export function postesCoutSavoirs(chiffreAffaires = SAVOIRS.chiffreAffaires): PosteCout[] {
  return [
    { libelle: "Chiffre d'affaires horaire moyen", euros: chiffreAffaires / HEURES_ANNEE },
    { libelle: 'Support (2 h à 25 €/h)', euros: 2 * 25 },
    { libelle: 'Équipe mobilisée (3 personnes × 1 h × 50 €/h)', euros: 3 * 50 },
    { libelle: 'Désabonnements et image (estimation)', euros: 500 },
    { libelle: 'Communication', euros: 100 },
  ];
}

export function coutHoraire(postes: readonly PosteCout[]): number {
  return postes.reduce((s, p) => s + p.euros, 0);
}

/** Gain annuel attendu : heures d'indisponibilité évitées × coût d'une heure. */
export function gainAnnuel(heuresActuelles: number, heuresCibles: number, coutParHeure: number): number {
  return Math.max(0, heuresActuelles - heuresCibles) * coutParHeure;
}

/** Retour sur investissement la première année, en % : (gain − coût) ÷ coût. */
export function retourSurInvestissementPct(gain: number, cout: number): number {
  if (cout <= 0) throw new RangeError('Le coût du plan doit être positif.');
  return ((gain - cout) / cout) * 100;
}

/** Délai de retour (mois) : coût ÷ gain mensuel. */
export function delaiRetourMois(cout: number, gainAnnuelEuros: number): number {
  return gainAnnuelEuros > 0 ? cout / (gainAnnuelEuros / 12) : Infinity;
}

/** Volume (Go) d'une heure de vidéo à un débit donné (Mbit/s). */
export function goParHeure(debitMbits: number): number {
  return (debitMbits * 1e6 * 3600) / 8 / 1e9;
}

/** Volume mensuel diffusé (To). */
export function volumeMensuelTo(abonnes: number, heuresParMois: number, goParHeureVideo: number): number {
  return (abonnes * heuresParMois * goParHeureVideo) / 1000;
}

/** Débit moyen (Gbit/s) correspondant à un volume mensuel (To) étalé sur `jours` jours. */
export function debitMoyenGbits(volumeTo: number, jours = 30): number {
  return (volumeTo * 1e12 * 8) / (jours * 86400) / 1e9;
}

/** Débit de pointe (Gbit/s) : spectateurs simultanés × débit de chaque flux. */
export function debitPointeGbits(spectateursSimultanes: number, debitMbits: number): number {
  return (spectateursSimultanes * debitMbits) / 1000;
}

/** Synthèse du calcul de justification (A1, A3, E15), à partir d'hypothèses modifiables. */
export interface HypothesesJustification {
  dispoMesuree: number;
  mttrH: number;
  objectif: number;
  coutParHeure: number;
  coutPlan: number;
  /** Diviseur de prudence appliqué au coût horaire (1 = hypothèse du livre). */
  prudence: number;
}

export interface BilanJustification {
  heuresActuelles: number;
  incidents: number;
  heuresCibles: number;
  heuresEvitees: number;
  coutHoraireRetenu: number;
  gain: number;
  roiPct: number;
  delaiMois: number;
}

export function justifier(h: HypothesesJustification): BilanJustification {
  const heuresActuelles = heuresIndisponibilite(h.dispoMesuree);
  const heuresCibles = heuresIndisponibilite(h.objectif);
  const coutHoraireRetenu = h.coutParHeure / h.prudence;
  const gain = gainAnnuel(heuresActuelles, heuresCibles, coutHoraireRetenu);
  return {
    heuresActuelles,
    incidents: nombreIncidents(heuresActuelles, h.mttrH),
    heuresCibles,
    heuresEvitees: Math.max(0, heuresActuelles - heuresCibles),
    coutHoraireRetenu,
    gain,
    roiPct: retourSurInvestissementPct(gain, h.coutPlan),
    delaiMois: delaiRetourMois(h.coutPlan, gain),
  };
}
