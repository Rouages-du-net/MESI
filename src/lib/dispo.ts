// Calculs de disponibilité, de fiabilité et de budget d'erreur.
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/dispo.test.ts (npm test). Toute valeur chiffrée citée dans une page doit
// pouvoir être recalculée ici.
//
// Conventions :
// - une disponibilité est un ratio entre 0 et 1 ; les pourcentages sont convertis à l'affichage ;
// - les durées sont en heures, sauf mention « Minutes » dans le nom ;
// - l'année compte 365 jours (8 760 h) et le « mois moyen » un douzième d'année (730 h).

export const HEURES_ANNEE = 365 * 24;

export interface Periode {
  id: string;
  libelle: string;
  heures: number;
}

export const PERIODES: Periode[] = [
  { id: 'jour', libelle: 'Jour', heures: 24 },
  { id: 'semaine', libelle: 'Semaine', heures: 7 * 24 },
  { id: '28j', libelle: '28 jours (février, fenêtre glissante de 4 semaines)', heures: 28 * 24 },
  { id: '30j', libelle: '30 jours', heures: 30 * 24 },
  { id: 'mois', libelle: 'Mois moyen (1/12 d’année)', heures: HEURES_ANNEE / 12 },
  { id: 'trimestre', libelle: 'Trimestre (1/4 d’année)', heures: HEURES_ANNEE / 4 },
  { id: 'annee', libelle: 'Année (365 jours)', heures: HEURES_ANNEE },
];

/** Disponibilité mesurée sur le temps : temps de bon fonctionnement / temps total. */
export function disponibilite(heuresDeFonctionnement: number, heuresTotales: number): number {
  if (heuresTotales <= 0) throw new RangeError('La période doit être positive.');
  return heuresDeFonctionnement / heuresTotales;
}

/** Disponibilité mesurée sur les requêtes (ou tout autre événement) : bonnes / total. */
export function disponibiliteParEvenements(bons: number, total: number): number {
  if (total <= 0) throw new RangeError('Il faut au moins un événement.');
  return bons / total;
}

/** Indisponibilité autorisée (en minutes) par un objectif sur une période. */
export function indisponibiliteAutoriseeMinutes(objectif: number, heures: number): number {
  return (1 - objectif) * heures * 60;
}

/** Nombre de « neuf » d'une disponibilité : 0,999 → 3 ; 0,9995 → 3,3. */
export function nombreDeNeuf(dispo: number): number {
  if (dispo >= 1) return Infinity;
  return -Math.log10(1 - dispo);
}

/** MTBF : temps moyen de bon fonctionnement entre deux pannes (convention du livre). */
export function mtbf(heuresDeFonctionnement: number, pannes: number): number {
  return pannes > 0 ? heuresDeFonctionnement / pannes : Infinity;
}

/** MTTR : temps moyen de rétablissement, de la panne au retour du service. */
export function mttr(heuresDIndisponibilite: number, pannes: number): number {
  return pannes > 0 ? heuresDIndisponibilite / pannes : 0;
}

/** Disponibilité en régime établi : MTBF / (MTBF + MTTR). */
export function disponibiliteDepuisMtbfMttr(mtbfHeures: number, mttrHeures: number): number {
  if (mtbfHeures === Infinity) return 1;
  return mtbfHeures / (mtbfHeures + mttrHeures);
}

/** Composants en série : tous doivent fonctionner. */
export function serie(dispos: number[]): number {
  return dispos.reduce((produit, a) => produit * a, 1);
}

/** n exemplaires redondants et indépendants : il suffit qu'un seul fonctionne. */
export function parallele(dispo: number, exemplaires: number): number {
  if (exemplaires < 1) throw new RangeError('Il faut au moins un exemplaire.');
  return 1 - (1 - dispo) ** exemplaires;
}

export interface Etage {
  nom: string;
  dispo: number;
  exemplaires: number;
}

/** Chaîne d'étages en série, chaque étage pouvant être redondé. */
export function composition(etages: Etage[]): number {
  return serie(etages.map((e) => parallele(e.dispo, e.exemplaires)));
}

// ---------------------------------------------------------------------------
// Budget d'erreur
// ---------------------------------------------------------------------------

export interface Incident {
  /** Jour de la fenêtre (1 = premier jour). */
  jour: number;
  /** Durée en minutes. */
  dureeMinutes: number;
  /** Part des utilisateurs ou des requêtes touchés, entre 0 et 1 (1 = panne totale). */
  impact: number;
  libelle?: string;
}

/** Budget d'erreur total d'une fenêtre, en minutes d'indisponibilité totale. */
export function budgetMinutes(objectif: number, jours: number): number {
  return indisponibiliteAutoriseeMinutes(objectif, jours * 24);
}

/** Minutes de budget consommées : durée pondérée par la part d'utilisateurs touchés. */
export function minutesConsommees(incidents: Incident[]): number {
  return incidents.reduce((total, i) => total + i.dureeMinutes * i.impact, 0);
}

/**
 * Part du budget encore disponible, en % (négative en cas de dépassement).
 * Équivaut à calculate_error_budget() du livre, exprimé en minutes.
 */
export function budgetRestantPct(objectif: number, jours: number, incidents: Incident[]): number {
  const budget = budgetMinutes(objectif, jours);
  return ((budget - minutesConsommees(incidents)) / budget) * 100;
}

/** Budget restant en %, d'après la disponibilité mesurée (formule du livre, chapitre 24). */
export function budgetRestantDepuisDispo(objectif: number, dispoMesuree: number): number {
  return ((1 - objectif - (1 - dispoMesuree)) / (1 - objectif)) * 100;
}

export type Niveau = 'vert' | 'jaune' | 'orange' | 'rouge';

export interface Politique {
  niveau: Niveau;
  consigne: string;
}

/** Politique de budget d'erreur du livre (chapitre 24), seuils sur le budget restant. */
export function politique(budgetRestant: number): Politique {
  if (budgetRestant > 50) return { niveau: 'vert', consigne: 'Déploiements libres.' };
  if (budgetRestant > 25)
    return { niveau: 'jaune', consigne: 'Déploiements avec prudence et tests renforcés.' };
  if (budgetRestant > 10)
    return { niveau: 'orange', consigne: 'Gel des déploiements non critiques.' };
  return { niveau: 'rouge', consigne: 'Gel de tous les déploiements, priorité à la fiabilité.' };
}

/** Taux de consommation (burn rate) : taux d'erreur observé / taux d'erreur autorisé. */
export function tauxDeConsommation(tauxDErreur: number, objectif: number): number {
  return tauxDErreur / (1 - objectif);
}

/** Heures avant épuisement d'un budget plein, à taux de consommation constant. */
export function heuresAvantEpuisement(jours: number, burnRate: number): number {
  return burnRate > 0 ? (jours * 24) / burnRate : Infinity;
}

/** Taux de consommation qui épuise `partDuBudget` (0–1) en `heuresAlerte` sur une fenêtre de `jours`. */
export function seuilAlerte(partDuBudget: number, jours: number, heuresAlerte: number): number {
  return (partDuBudget * jours * 24) / heuresAlerte;
}

// ---------------------------------------------------------------------------
// Mise en forme (français)
// ---------------------------------------------------------------------------

const nf = (max: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: max, minimumFractionDigits: 0 });

/** 0.99943 → « 99,943 % » (chiffres significatifs adaptés au nombre de neuf). */
export function formatPct(dispo: number, decimales?: number): string {
  const d = decimales ?? Math.min(6, Math.max(2, Math.ceil(nombreDeNeuf(dispo)) + 1));
  return `${nf(d).format(dispo * 100)} %`;
}

export function formatNombre(n: number, decimales = 2): string {
  return nf(decimales).format(n);
}

/** Durée lisible à partir de minutes : « 43 min 48 s », « 8 h 46 min », « 3 j 15 h ». */
export function formatDuree(minutes: number): string {
  if (!Number.isFinite(minutes)) return '∞';
  const signe = minutes < 0 ? '−' : '';
  let s = Math.round(Math.abs(minutes) * 60);
  if (s === 0) return '0 s';
  const j = Math.floor(s / 86400);
  s -= j * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  const parties: string[] = [];
  if (j) parties.push(`${j} j`, ...(h ? [`${h} h`] : []));
  else if (h) parties.push(`${h} h`, ...(m ? [`${m} min`] : []));
  else if (m) parties.push(`${m} min`, ...(s ? [`${s} s`] : []));
  else parties.push(`${s} s`);
  return signe + parties.join(' ');
}

/** Lit un nombre saisi en français (« 99,9 », « 1 000 », « 57.5 »). NaN si illisible. */
export function lireNombre(saisie: string): number {
  const propre = saisie.replace(/[\s  %]/g, '').replace(',', '.');
  if (propre === '' || !/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(propre)) return NaN;
  return Number(propre);
}
