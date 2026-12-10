// Calculs du chapitre 18 : classification et priorisation des incidents (partie V du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/priorisation.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions :
// - les durées sont comptées en minutes ;
// - les instants sont des objets Date lus en UTC (getUTCDay, getUTCHours…) : ils représentent une
//   heure « murale » sans fuseau, comme les datetime naïfs du livre. Le résultat ne dépend donc
//   pas du fuseau de la machine qui exécute le calcul ;
// - les parts d'utilisateurs sont des fractions : 0,3 pour 30 %.

// ---------------------------------------------------------------------------
// Matrice impact × urgence (sections 18.2 et 18.3)
// ---------------------------------------------------------------------------

export type Niveau = 'faible' | 'moyen' | 'eleve';
export type Priorite = 'P1' | 'P2' | 'P3' | 'P4';

export const NIVEAUX: Niveau[] = ['faible', 'moyen', 'eleve'];
export const PRIORITES: Priorite[] = ['P1', 'P2', 'P3', 'P4'];

export const LIBELLE_IMPACT: Record<Niveau, string> = { faible: 'faible', moyen: 'moyen', eleve: 'élevé' };
export const LIBELLE_URGENCE: Record<Niveau, string> = { faible: 'faible', moyen: 'moyenne', eleve: 'élevée' };

/** Matrice symétrique 3 × 3 du chapitre : MATRICE[impact][urgence]. */
export const MATRICE: Record<Niveau, Record<Niveau, Priorite>> = {
  eleve: { faible: 'P3', moyen: 'P2', eleve: 'P1' },
  moyen: { faible: 'P4', moyen: 'P3', eleve: 'P2' },
  faible: { faible: 'P4', moyen: 'P4', eleve: 'P3' },
};

export function prioriteMatrice(impact: Niveau, urgence: Niveau): Priorite {
  return MATRICE[impact][urgence];
}

/** Rang d'une priorité : 1 pour P1 (la plus haute), 4 pour P4. */
export function rang(p: Priorite): number {
  return Number(p.slice(1));
}

/** La plus haute de plusieurs priorités (P1 l'emporte sur P2…). */
export function plusHaute(...ps: Priorite[]): Priorite {
  return ps.reduce((a, b) => (rang(b) < rang(a) ? b : a));
}

// ---------------------------------------------------------------------------
// Critères observables (section 18.4) et justification (section 18.9)
// ---------------------------------------------------------------------------

export type Contournement = 'aucun' | 'couteux' | 'acceptable';

export interface Constat {
  /** Le service figure dans la liste des services critiques validée par le métier. */
  serviceCritique: boolean;
  /** Part des utilisateurs du service touchés (0 à 1). */
  partUtilisateurs: number;
  /** true : les personnes touchées sont bloquées ; false : service dégradé (lent, partiel). */
  inutilisable: boolean;
  /** Données perdues, corrompues ou exposées, ou compromission de sécurité avérée. */
  donneesOuSecurite?: boolean;
  /** Conséquence réglementaire ou contractuelle directe. */
  reglementaire?: boolean;
  /** Contournement pour les personnes touchées. */
  contournement: Contournement;
  /** L'impact s'étend à vue d'œil. */
  aggravation?: boolean;
  /** Heures avant une échéance métier (paie, clôture…), null s'il n'y en a pas. */
  echeanceH?: number | null;
}

export interface Evaluation {
  niveau: Niveau;
  motif: string;
}

const pourcent = (x: number) => `${Math.round(x * 100)} %`;
const heures = (h: number) => `${String(h).replace('.', ',')} h`;

/** Impact : un seul critère suffit, examinés du plus grave au moins grave. */
export function evaluerImpact(c: Constat): Evaluation {
  if (c.donneesOuSecurite) return { niveau: 'eleve', motif: 'données ou sécurité compromises' };
  if (c.reglementaire) return { niveau: 'eleve', motif: 'conséquence réglementaire ou contractuelle directe' };
  if (c.serviceCritique && c.inutilisable && c.partUtilisateurs >= 0.5)
    return { niveau: 'eleve', motif: 'service critique inutilisable pour la majorité' };
  if (c.serviceCritique && c.partUtilisateurs >= 0.1)
    return { niveau: 'moyen', motif: `service critique, ${pourcent(c.partUtilisateurs)} des utilisateurs touchés` };
  if (c.inutilisable && c.partUtilisateurs >= 0.5)
    return { niveau: 'moyen', motif: `service non critique inutilisable pour ${pourcent(c.partUtilisateurs)} des utilisateurs` };
  return { niveau: 'faible', motif: 'impact limité à quelques utilisateurs, ou gêne sans blocage' };
}

/**
 * Urgence. « Aucun contournement » ne rend l'urgence élevée que si les personnes sont
 * réellement bloquées : un service lent mais utilisable est déjà, de fait, un contournement
 * coûteux (urgence moyenne). Le script du livre (section 18.9) classait en urgence élevée tout
 * incident sans contournement déclaré, même simplement dégradé.
 */
export function evaluerUrgence(c: Constat): Evaluation {
  const e = c.echeanceH ?? null;
  if (c.aggravation) return { niveau: 'eleve', motif: 'l’impact s’étend' };
  if (e !== null && e <= 4) return { niveau: 'eleve', motif: `échéance métier dans ${heures(e)}` };
  if (c.inutilisable && c.contournement === 'aucun') return { niveau: 'eleve', motif: 'personnes bloquées, sans contournement' };
  if (c.contournement === 'couteux') return { niveau: 'moyen', motif: 'contournement coûteux' };
  if (c.contournement === 'aucun') return { niveau: 'moyen', motif: 'service dégradé mais utilisable' };
  if (e !== null && e <= 48) return { niveau: 'moyen', motif: `échéance métier dans ${heures(e)}` };
  return { niveau: 'faible', motif: 'contournement acceptable, pas d’échéance proche' };
}

export interface Decision {
  impact: Evaluation;
  urgence: Evaluation;
  /** Priorité donnée par la matrice seule. */
  grille: Priorite;
  /** Priorité proposée, après plancher éventuel. */
  priorite: Priorite;
  motifs: string[];
}

/** Applique les critères, la matrice, puis le plancher « données ou sécurité : jamais sous P2 ». */
export function prioriser(c: Constat): Decision {
  const impact = evaluerImpact(c);
  const urgence = evaluerUrgence(c);
  const grille = prioriteMatrice(impact.niveau, urgence.niveau);
  const motifs = [
    `impact ${LIBELLE_IMPACT[impact.niveau]} (${impact.motif})`,
    `urgence ${LIBELLE_URGENCE[urgence.niveau]} (${urgence.motif})`,
  ];
  let priorite = grille;
  if (c.donneesOuSecurite && rang(grille) > 2) {
    priorite = 'P2';
    motifs.push('relevé à P2 : données ou sécurité compromises (plancher)');
  }
  return { impact, urgence, grille, priorite, motifs };
}

/** Les cinq cas du script de la section 18.9. */
export const CAS_SCRIPT: { nom: string; constat: Constat }[] = [
  { nom: 'Site marchand arrêté', constat: { serviceCritique: true, partUtilisateurs: 1, inutilisable: true, contournement: 'aucun' } },
  {
    nom: 'Fuite de données RH (accès fautif déjà coupé)',
    constat: { serviceCritique: false, partUtilisateurs: 0, inutilisable: false, donneesOuSecurite: true, contournement: 'acceptable' },
  },
  {
    nom: 'Paie lente, virements dans 3 h',
    constat: { serviceCritique: true, partUtilisateurs: 1, inutilisable: false, contournement: 'couteux', echeanceH: 3 },
  },
  {
    nom: 'VPN d’un commercial, démonstration dans 2 h',
    constat: { serviceCritique: false, partUtilisateurs: 0.01, inutilisable: true, contournement: 'aucun', echeanceH: 2 },
  },
  { nom: 'Imprimante d’un étage', constat: { serviceCritique: false, partUtilisateurs: 0.05, inutilisable: true, contournement: 'acceptable' } },
];

// ---------------------------------------------------------------------------
// Le score pondéré sur 100 points (section 18.9, première approche, à ne pas suivre)
// ---------------------------------------------------------------------------

export interface IncidentScore {
  utilisateurs?: number;
  caParHeure?: number;
  criticite?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  contournement?: boolean;
  contournementComplexe?: boolean;
  public?: boolean;
  vip?: boolean;
}

/** Réplique exacte du script additif du livre. */
export function scorePondere(i: IncidentScore): { score: number; priorite: Priorite } {
  let s = 0;
  const u = i.utilisateurs ?? 0;
  s += u > 1000 ? 30 : u > 100 ? 20 : u > 10 ? 10 : 5;
  const ca = i.caParHeure ?? 0;
  s += ca > 10000 ? 25 : ca > 1000 ? 15 : ca > 100 ? 5 : 0;
  s += { CRITICAL: 20, HIGH: 15, MEDIUM: 10, LOW: 5 }[i.criticite ?? 'LOW'];
  s += !i.contournement ? 15 : i.contournementComplexe ? 10 : 5;
  s += i.public ? 10 : i.vip ? 7 : 2;
  const priorite: Priorite = s >= 70 ? 'P1' : s >= 50 ? 'P2' : s >= 30 ? 'P3' : 'P4';
  return { score: s, priorite };
}

// ---------------------------------------------------------------------------
// Délais par priorité, heures ouvrées, pauses (section 18.8)
// ---------------------------------------------------------------------------

export type Decompte = 'calendaire' | 'ouvre';

export interface Objectif {
  /** Délai de prise en charge, en minutes (ouvrées si decompte = 'ouvre'). */
  priseEnCharge: number;
  /** Délai de rétablissement, en minutes. */
  retablissement: number;
  decompte: Decompte;
}

/** Plage ouvrée : du lundi au vendredi, 9 h - 18 h (9 h par jour). */
export const OUVERTURE_H = 9;
export const FERMETURE_H = 18;
const JOUR_OUVRE_MIN = (FERMETURE_H - OUVERTURE_H) * 60;

/** Exemple du chapitre, à adapter au contrat : 3 jours ouvrés = 27 h ouvrées, 5 jours = 45 h. */
export const OBJECTIFS: Record<Priorite, Objectif> = {
  P1: { priseEnCharge: 15, retablissement: 4 * 60, decompte: 'calendaire' },
  P2: { priseEnCharge: 60, retablissement: 24 * 60, decompte: 'calendaire' },
  P3: { priseEnCharge: 4 * 60, retablissement: 3 * JOUR_OUVRE_MIN, decompte: 'ouvre' },
  P4: { priseEnCharge: JOUR_OUVRE_MIN, retablissement: 5 * JOUR_OUVRE_MIN, decompte: 'ouvre' },
};

const MIN_MS = 60_000;
const JOUR_MS = 24 * 60 * MIN_MS;

/** Instant « mural » : dateHeure(2026, 2, 13, 16) pour le vendredi 13 février 2026 à 16 h. */
export function dateHeure(annee: number, mois: number, jour: number, h = 0, min = 0): Date {
  return new Date(Date.UTC(annee, mois - 1, jour, h, min));
}

function minuitDe(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function cleJour(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Un jour est ouvré s'il tombe du lundi au vendredi et n'est pas férié (« AAAA-MM-JJ »). */
export function estJourOuvre(d: Date, feries: readonly string[] = []): boolean {
  const j = d.getUTCDay();
  return j >= 1 && j <= 5 && !feries.includes(cleJour(d));
}

/** Minutes comprises dans les plages ouvrées entre debut et fin (0 si fin ≤ debut). */
export function dureeOuvree(debut: Date, fin: Date, feries: readonly string[] = []): number {
  let total = 0;
  for (let jour = minuitDe(debut); jour < fin; jour = new Date(jour.getTime() + JOUR_MS)) {
    if (!estJourOuvre(jour, feries)) continue;
    const a = Math.max(debut.getTime(), jour.getTime() + OUVERTURE_H * 60 * MIN_MS);
    const b = Math.min(fin.getTime(), jour.getTime() + FERMETURE_H * 60 * MIN_MS);
    if (b > a) total += (b - a) / MIN_MS;
  }
  return total;
}

/** Minutes entre debut et fin selon le décompte (0 si fin ≤ debut). */
export function mesurer(debut: Date, fin: Date, decompte: Decompte, feries: readonly string[] = []): number {
  if (fin <= debut) return 0;
  return decompte === 'calendaire' ? (fin.getTime() - debut.getTime()) / MIN_MS : dureeOuvree(debut, fin, feries);
}

export type Intervalle = [Date, Date];

/** Pauses ramenées à [debut, fin], vides retirées, chevauchements fusionnés. */
export function normaliserPauses(pauses: readonly Intervalle[], debut: Date, fin: Date): Intervalle[] {
  const coupees = pauses
    .map(([a, b]) => [new Date(Math.max(a.getTime(), debut.getTime())), new Date(Math.min(b.getTime(), fin.getTime()))] as Intervalle)
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0].getTime() - y[0].getTime());
  const fusion: Intervalle[] = [];
  for (const p of coupees) {
    const der = fusion[fusion.length - 1];
    if (der && p[0] <= der[1]) der[1] = new Date(Math.max(der[1].getTime(), p[1].getTime()));
    else fusion.push([p[0], p[1]]);
  }
  return fusion;
}

/**
 * Durée décomptée : mesure entre debut et fin, moins les pauses (attente du demandeur, si le
 * contrat le prévoit). Les pauses sont d'abord ramenées à l'intervalle et fusionnées : une
 * pause hors de l'intervalle ne doit rien retrancher (ni ajouter), une pause saisie deux fois
 * ne doit pas compter double. Le script du livre ne le garantissait pas en décompte 24 h/24.
 */
export function duree(
  debut: Date,
  fin: Date,
  decompte: Decompte,
  pauses: readonly Intervalle[] = [],
  feries: readonly string[] = [],
): number {
  let d = mesurer(debut, fin, decompte, feries);
  for (const [a, b] of normaliserPauses(pauses, debut, fin)) d -= mesurer(a, b, decompte, feries);
  return d;
}

/** Une minute [t, t + 1 min[ est-elle décomptée ? */
function minuteComptee(t: Date, decompte: Decompte, pauses: readonly Intervalle[], feries: readonly string[]): boolean {
  if (pauses.some(([a, b]) => t >= a && t < b)) return false;
  if (decompte === 'calendaire') return true;
  if (!estJourOuvre(t, feries)) return false;
  const h = t.getUTCHours() + t.getUTCMinutes() / 60;
  return h >= OUVERTURE_H && h < FERMETURE_H;
}

/**
 * Échéance : instant où `minutes` minutes décomptées se sont écoulées depuis debut.
 * Vendredi 16 h + 4 h ouvrées = lundi 11 h. Calcul minute par minute (borné à 120 jours),
 * simple et sûr, y compris avec jours fériés et pauses.
 */
export function echeance(
  debut: Date,
  minutes: number,
  decompte: Decompte,
  pauses: readonly Intervalle[] = [],
  feries: readonly string[] = [],
): Date | null {
  if (decompte === 'calendaire' && pauses.length === 0) return new Date(debut.getTime() + minutes * MIN_MS);
  let reste = minutes;
  let t = debut.getTime();
  const limite = t + 120 * JOUR_MS;
  while (reste > 0) {
    if (t > limite) return null;
    if (minuteComptee(new Date(t), decompte, pauses, feries)) reste--;
    t += MIN_MS;
  }
  // Fin de la dernière minute décomptée ; si l'échéance tombe pile à la fermeture, on la garde
  return new Date(t);
}

export interface IncidentDelais {
  priorite: Priorite;
  /** Début de l'impact, s'il est connu (vision des utilisateurs). */
  debutImpact?: Date | null;
  ouverture: Date;
  priseEnCharge?: Date | null;
  retabli?: Date | null;
  pauses?: Intervalle[];
}

export interface EtapeDelai {
  minutes: number;
  objectif: number;
  respecte: boolean;
  enCours: boolean;
  /** Instant limite, pauses comprises. */
  limite: Date | null;
}

export interface OptionsDelais {
  /** Point de départ du rétablissement : début de l'impact (pilotage) ou ouverture (contrat). */
  depart?: 'impact' | 'ouverture';
  feries?: readonly string[];
}

/**
 * Vérifie les deux délais d'un incident, résolu ou encore ouvert (un incident ouvert peut déjà
 * avoir dépassé son délai). La prise en charge part de l'ouverture : on ne peut pas réagir avant
 * d'être alerté ; les pauses ne s'y appliquent pas.
 */
export function verifierDelais(
  inc: IncidentDelais,
  maintenant: Date,
  options: OptionsDelais = {},
): { priseEnCharge: EtapeDelai; retablissement: EtapeDelai; depart: Date } {
  const obj = OBJECTIFS[inc.priorite];
  const feries = options.feries ?? [];
  const pauses = inc.pauses ?? [];
  const finPec = inc.priseEnCharge ?? maintenant;
  const pec = duree(inc.ouverture, finPec, obj.decompte, [], feries);
  const depart = (options.depart ?? 'impact') === 'impact' && inc.debutImpact ? inc.debutImpact : inc.ouverture;
  const finRet = inc.retabli ?? maintenant;
  const ret = duree(depart, finRet, obj.decompte, pauses, feries);
  return {
    depart,
    priseEnCharge: {
      minutes: pec,
      objectif: obj.priseEnCharge,
      respecte: pec <= obj.priseEnCharge,
      enCours: !inc.priseEnCharge,
      limite: echeance(inc.ouverture, obj.priseEnCharge, obj.decompte, [], feries),
    },
    retablissement: {
      minutes: ret,
      objectif: obj.retablissement,
      respecte: ret <= obj.retablissement,
      enCours: !inc.retabli,
      limite: echeance(depart, obj.retablissement, obj.decompte, pauses, feries),
    },
  };
}

/** Les trois incidents du script delais.py du livre, vus le mercredi 18 février 2026 à 9 h. */
export const MAINTENANT_LIVRE = dateHeure(2026, 2, 18, 9);
export const INCIDENTS_LIVRE: { nom: string; inc: IncidentDelais }[] = [
  {
    nom: 'INC-201 (P1)',
    inc: {
      priorite: 'P1',
      debutImpact: dateHeure(2026, 2, 16, 10, 12),
      ouverture: dateHeure(2026, 2, 16, 10, 30),
      priseEnCharge: dateHeure(2026, 2, 16, 10, 40),
      retabli: dateHeure(2026, 2, 16, 12, 15),
    },
  },
  {
    nom: 'INC-202 (P3)',
    inc: {
      priorite: 'P3',
      ouverture: dateHeure(2026, 2, 13, 16),
      priseEnCharge: dateHeure(2026, 2, 16, 9, 30),
      retabli: dateHeure(2026, 2, 18, 11),
      pauses: [[dateHeure(2026, 2, 16, 14), dateHeure(2026, 2, 17, 10)]],
    },
  },
  {
    nom: 'INC-203 (P2)',
    inc: { priorite: 'P2', ouverture: dateHeure(2026, 2, 17, 8), priseEnCharge: dateHeure(2026, 2, 17, 8, 20) },
  },
];

// ---------------------------------------------------------------------------
// Reclassement en cours d'incident (section 18.6)
// ---------------------------------------------------------------------------

export interface Changement {
  instant: Date;
  priorite: Priorite;
}

/**
 * Trois façons de mesurer le rétablissement d'un incident reclassé :
 * - 'plus-haute' : la plus haute priorité atteinte avant le rétablissement, comptée depuis le
 *   départ de l'incident (règle la plus courante, celle du chapitre) ;
 * - 'relance' : la plus haute priorité, mais le compteur repart au moment où elle est atteinte
 *   (acceptable si c'est écrit, mais cela flatte les chiffres) ;
 * - 'finale' : la priorité en vigueur à la fin (le piège : abaisser un P1 à la 3e heure le
 *   « sort » de son délai).
 */
export type MethodeReclassement = 'plus-haute' | 'relance' | 'finale';

export interface MesureReclassement {
  priorite: Priorite;
  depart: Date;
  minutes: number;
  objectif: number;
  respecte: boolean;
}

/** Historique trié ; le premier élément est la priorité initiale, à l'ouverture. */
export function mesurerReclassement(
  historique: readonly Changement[],
  retabli: Date,
  methode: MethodeReclassement,
  feries: readonly string[] = [],
): MesureReclassement {
  const avant = historique.filter((c) => c.instant <= retabli);
  const ouverture = historique[0].instant;
  let priorite: Priorite;
  let depart = ouverture;
  if (methode === 'finale') {
    priorite = avant[avant.length - 1].priorite;
  } else {
    priorite = plusHaute(...avant.map((c) => c.priorite));
    if (methode === 'relance') depart = avant.find((c) => c.priorite === priorite)!.instant;
  }
  const obj = OBJECTIFS[priorite];
  const minutes = duree(depart, retabli, obj.decompte, [], feries);
  return { priorite, depart, minutes, objectif: obj.retablissement, respecte: minutes <= obj.retablissement };
}

/**
 * Abaissements faits trop tôt : avant le rétablissement, ou moins de `stabiliteMin` minutes
 * après (règle « relever sans hésiter, abaisser avec prudence »).
 */
export function abaissementsPrematures(historique: readonly Changement[], retabli: Date | null, stabiliteMin = 30): Changement[] {
  const res: Changement[] = [];
  for (let i = 1; i < historique.length; i++) {
    const c = historique[i];
    if (rang(c.priorite) <= rang(historique[i - 1].priorite)) continue;
    if (!retabli || c.instant.getTime() < retabli.getTime() + stabiliteMin * MIN_MS) res.push(c);
  }
  return res;
}

// ---------------------------------------------------------------------------
// Taux de respect et distribution (section 18.8)
// ---------------------------------------------------------------------------

export function tauxRespect(durees: readonly number[], objectif: number): number {
  return durees.length ? durees.filter((d) => d <= objectif).length / durees.length : 1;
}

export function mediane(valeurs: readonly number[]): number {
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Budget d'indisponibilité mensuel (mois de 30 jours) d'un objectif de disponibilité, en minutes. */
export function budgetMensuelMin(objectif: number): number {
  return 30 * 24 * 60 * (1 - objectif);
}

// ---------------------------------------------------------------------------
// File de tickets à prioriser (exercice)
// ---------------------------------------------------------------------------

export interface Ticket {
  id: string;
  texte: string;
  impact: Niveau;
  urgence: Niveau;
  /** Autres niveaux défendables, avec un jugement explicite. */
  impactsAdmis?: Niveau[];
  urgencesAdmises?: Niveau[];
  /** Priorités acceptées ; la première est celle de la grille. */
  priorites: Priorite[];
  explication: string;
}

export interface Reponse {
  impact: Niveau | '';
  urgence: Niveau | '';
  priorite: Priorite | '';
}

export interface Correction {
  impactOk: boolean;
  urgenceOk: boolean;
  prioriteOk: boolean;
  /** La priorité choisie est-elle celle que donne la matrice pour l'impact et l'urgence choisis ? */
  coherente: boolean;
  grille: Priorite | null;
}

export function corrigerTicket(t: Ticket, r: Reponse): Correction {
  const impactOk = r.impact !== '' && (r.impact === t.impact || (t.impactsAdmis ?? []).includes(r.impact));
  const urgenceOk = r.urgence !== '' && (r.urgence === t.urgence || (t.urgencesAdmises ?? []).includes(r.urgence));
  const prioriteOk = r.priorite !== '' && t.priorites.includes(r.priorite);
  const grille = r.impact !== '' && r.urgence !== '' ? prioriteMatrice(r.impact, r.urgence) : null;
  return { impactOk, urgenceOk, prioriteOk, coherente: grille !== null && grille === r.priorite, grille };
}

/** Score de la file : nombre de tickets dont la priorité est acceptée. */
export function scoreFile(tickets: readonly Ticket[], reponses: readonly Reponse[]): number {
  return tickets.filter((t, i) => corrigerTicket(t, reponses[i]).prioriteOk).length;
}

export const FILE_TICKETS: Ticket[] = [
  {
    id: 'T1',
    texte: 'Lundi 10 h. Le portail client (service critique) renvoie une erreur pour 30 % des connexions ; en réessayant, il fonctionne parfois.',
    impact: 'moyen',
    urgence: 'eleve',
    urgencesAdmises: ['moyen'],
    priorites: ['P2', 'P3'],
    explication:
      'Impact moyen : service critique touché pour une partie de ses utilisateurs (30 %, au-dessus du seuil de 10 %), sans être inutilisable pour la majorité. Urgence élevée si l’on juge que « réessayer » n’est pas un contournement acceptable pour des clients (P2), moyenne sinon (P3). On retient P2 et on surveille l’aggravation.',
  },
  {
    id: 'T2',
    texte: 'Mardi 15 h. Le directeur général ne reçoit plus ses courriels sur son téléphone ; ils arrivent normalement sur son ordinateur.',
    impact: 'faible',
    urgence: 'faible',
    urgencesAdmises: ['eleve'],
    priorites: ['P4', 'P3'],
    explication:
      'Impact faible (une personne), contournement acceptable (l’ordinateur) : P4. S’il part en déplacement sans ordinateur dans l’heure, l’urgence devient élevée : P3. Son rang ne change pas l’impact.',
  },
  {
    id: 'T3',
    texte: 'Mercredi 23 h. L’antivirus signale un rançongiciel sur un serveur de fichiers ; des fichiers sont en cours de chiffrement.',
    impact: 'eleve',
    urgence: 'eleve',
    priorites: ['P1'],
    explication:
      'Données compromises (impact élevé), impact qui s’étend (urgence élevée) : P1, incident majeur et incident de sécurité. Isoler le serveur du réseau sans l’éteindre, prévenir le responsable de la sécurité, examiner les obligations de notification (données personnelles, NIS 2 selon le secteur).',
  },
  {
    id: 'T4',
    texte: 'Jeudi 9 h, le 12 du mois. La paie (service critique, traitée le 25) ne génère plus les bulletins de test.',
    impact: 'moyen',
    urgence: 'faible',
    urgencesAdmises: ['moyen'],
    priorites: ['P4', 'P3'],
    explication:
      'Impact moyen : une fonction de la paie est bloquée, pas encore le service rendu aux salariés. Échéance dans 13 jours : urgence faible, P4 par la grille. Relever l’urgence à moyenne (P3) se défend : la paie ne tolère aucun retard et il faut une marge pour tester la correction. Une échéance lointaine n’est pas une absence d’échéance.',
  },
  {
    id: 'T5',
    texte: 'Vendredi 17 h. Un disque est en panne dans une grappe RAID 6 de huit disques du serveur de sauvegarde. Aucun impact visible.',
    impact: 'faible',
    urgence: 'moyen',
    priorites: ['P4', 'P3'],
    explication:
      'Impact faible (rien de visible). Le RAID 6 supporte deux pannes et n’en supporte plus qu’une : urgence moyenne, P4 par la grille. Beaucoup d’organisations ajoutent un plancher « perte de redondance : au moins P3 ». Avec un RAID 5, il n’y aurait plus aucune redondance : urgence élevée, P3 par la grille, et un délai P3 (3 jours ouvrés, soit mercredi 17 h) qui paraîtra long pour un serveur de sauvegarde sans redondance.',
  },
  {
    id: 'T6',
    texte: 'Lundi 14 h. Le serveur d’archivage des factures de l’an dernier est en panne : tout le service comptable est privé des archives, dont personne n’a besoin avant le contrôle fiscal du mois prochain.',
    impact: 'moyen',
    urgence: 'faible',
    priorites: ['P4'],
    explication:
      'Impact moyen : un service entier est privé d’un outil. Urgence faible : rien de bloquant avant plusieurs semaines. P4, avec un délai qui garantit le retour avant le contrôle.',
  },
  {
    id: 'T7',
    texte: 'Mardi 10 h. Le poste du seul commercial qui présente une démonstration à un gros client à 11 h ne démarre plus.',
    impact: 'faible',
    urgence: 'eleve',
    priorites: ['P3'],
    explication:
      'Impact faible (une personne), urgence élevée (échéance dans l’heure) : P3. Ce n’est pas un P1, mais il doit passer avant les P4 de la file : un poste de prêt préparé règle l’échéance.',
  },
  {
    id: 'T8',
    texte: 'Samedi 11 h. Sur le site marchand, tous les paiements par carte sont refusés depuis 10 minutes.',
    impact: 'eleve',
    urgence: 'eleve',
    priorites: ['P1'],
    explication:
      'Service critique inutilisable pour tous (impact élevé), clients bloqués sans contournement et perte de chiffre d’affaires à chaque minute (urgence élevée) : P1, astreinte et procédure d’incident majeur.',
  },
];

// ---------------------------------------------------------------------------
// Formatage
// ---------------------------------------------------------------------------

/** « 2 h 03 », « 17 h 00 », « 0 h 10 » (format du livre). */
export function hm(minutes: number): string {
  const m = Math.round(minutes);
  const signe = m < 0 ? '−' : '';
  const a = Math.abs(m);
  return `${signe}${Math.floor(a / 60)} h ${String(a % 60).padStart(2, '0')}`;
}

const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

/** « ven. 13/02 16:00 ». */
export function formatInstant(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${JOURS[d.getUTCDay()]} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** Lit la valeur d'un champ datetime-local (« 2026-02-13T16:00 ») ; null si vide ou illisible. */
export function lireInstant(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s.trim())) return null;
  const d = new Date(`${s.trim()}:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Valeur pour un champ datetime-local. */
export function ecrireInstant(d: Date): string {
  return d.toISOString().slice(0, 16);
}

/** Liste de jours fériés saisie « 2026-05-14, 2026-05-25 » ; les entrées illisibles sont ignorées. */
export function lireFeries(s: string): string[] {
  return s
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
}
