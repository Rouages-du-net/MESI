// Règles et calculs du chapitre 25 : RGPD et exploitation du SI (partie VII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/rgpd.test.ts (npm test).
//
// Conventions : une date est un nombre de millisecondes UTC à minuit ; aucune conversion de fuseau.
// Ces outils illustrent des règles de droit : ils ne remplacent pas l'avis d'un juriste ou du DPO.

import type { ElementACorriger } from './cas-sante.ts';

/** Élément d'un exercice « un choix par élément » (composant ExerciceClassement). */
export interface ElementClassement<T extends string = string> extends ElementACorriger<T> {
  texte: string;
  pourquoi: string;
}

// ---------------------------------------------------------------------------
// 25.1 Donnée personnelle, pseudonymisée, ou hors du champ du RGPD
// ---------------------------------------------------------------------------

export type StatutDonnee = 'directe' | 'pseudonymisee' | 'hors-champ';

export const STATUTS_DONNEE: { cle: StatutDonnee; libelle: string }[] = [
  { cle: 'directe', libelle: 'Donnée personnelle' },
  { cle: 'pseudonymisee', libelle: 'Donnée personnelle pseudonymisée' },
  { cle: 'hors-champ', libelle: 'Pas une donnée personnelle' },
];

export const DONNEES_A_CLASSER: ElementClassement<StatutDonnee>[] = [
  {
    id: 'ip',
    texte: 'Une adresse IP complète dans un journal d’accès web',
    attendu: 'directe',
    pourquoi: 'Pas de nom, mais une personne identifiable avec l’aide du fournisseur d’accès ou d’un compte connecté.',
  },
  {
    id: 'poste',
    texte: 'Le nom de machine « pc-jmartin » dans l’outil de supervision',
    attendu: 'directe',
    pourquoi: 'Le nom du poste désigne son utilisateur.',
  },
  {
    id: 'cpu',
    texte: 'La charge moyenne du processeur d’un serveur, minute par minute',
    attendu: 'hors-champ',
    pourquoi: 'Cette mesure décrit une machine partagée, pas une personne.',
  },
  {
    id: 'hmac',
    texte: 'L’empreinte à clé (HMAC) d’une adresse électronique ; la clé est dans votre coffre de secrets',
    attendu: 'pseudonymisee',
    acceptes: ['directe'],
    pourquoi: 'Vous détenez la clé : vous pouvez retrouver la personne. Pour vous, la donnée reste personnelle.',
  },
  {
    id: 'compte',
    texte: 'Un compte renommé « Client supprimé », toujours relié à ses commandes et à ses factures',
    attendu: 'pseudonymisee',
    acceptes: ['directe'],
    pourquoi: 'Les factures conservées permettent de retrouver le client : le compte n’est pas anonyme.',
  },
  {
    id: 'total',
    texte: 'Le nombre total de connexions du mois, tous utilisateurs confondus (18 400)',
    attendu: 'hors-champ',
    pourquoi: 'Un total sur un grand nombre de personnes ne permet d’en isoler aucune. Sur trois utilisateurs, la réponse serait à revoir.',
  },
];

// ---------------------------------------------------------------------------
// 25.3 et 25.4 Registre (art. 30) et délégué (art. 37)
// ---------------------------------------------------------------------------

export interface Organisme {
  effectif: number;
  /** Autorité ou organisme public (hors fonction juridictionnelle). */
  public: boolean;
  /** Activité de base : suivi régulier et systématique de personnes à grande échelle. */
  suiviGrandeEchelle: boolean;
  /** Activité de base : données sensibles ou d'infractions, à grande échelle. */
  sensiblesGrandeEchelle: boolean;
  /** Au moins un traitement qui n'est pas occasionnel : paie, clients, journaux… */
  nonOccasionnel: boolean;
  /** Au moins un traitement susceptible de comporter un risque pour les personnes. */
  risque: boolean;
  /** Au moins un traitement de données sensibles (art. 9) ou d'infractions (art. 10). */
  sensibles: boolean;
}

export interface Obligation {
  obligatoire: boolean;
  motifs: string[];
}

/** Article 30.5 : dispense sous 250 employés, sauf trois exceptions (une seule suffit). */
export function registreObligatoire(o: Organisme): Obligation {
  const motifs: string[] = [];
  if (o.effectif >= 250) motifs.push('250 employés ou plus');
  if (o.risque) motifs.push('traitement susceptible de comporter un risque pour les personnes');
  if (o.nonOccasionnel) motifs.push('traitement qui n’est pas occasionnel');
  if (o.sensibles || o.sensiblesGrandeEchelle) motifs.push('données sensibles ou d’infractions');
  return { obligatoire: motifs.length > 0, motifs };
}

/** Article 37.1 : trois cas, sans aucun seuil d'effectif. */
export function delegueObligatoire(o: Organisme): Obligation {
  const motifs: string[] = [];
  if (o.public) motifs.push('autorité ou organisme public (37.1.a)');
  if (o.suiviGrandeEchelle) motifs.push('suivi régulier et systématique à grande échelle (37.1.b)');
  if (o.sensiblesGrandeEchelle) motifs.push('données sensibles ou d’infractions à grande échelle (37.1.c)');
  return { obligatoire: motifs.length > 0, motifs };
}

// ---------------------------------------------------------------------------
// 25.6 Analyse d'impact : les neuf critères du Comité européen
// ---------------------------------------------------------------------------

export type CritereAipd =
  | 'evaluation' | 'decision' | 'surveillance' | 'sensibles' | 'echelle'
  | 'croisement' | 'vulnerables' | 'innovant' | 'exclusion';

export const CRITERES_AIPD: { cle: CritereAipd; libelle: string }[] = [
  { cle: 'evaluation', libelle: 'Évaluation ou notation de personnes' },
  { cle: 'decision', libelle: 'Décision automatisée avec effet juridique ou similaire' },
  { cle: 'surveillance', libelle: 'Surveillance systématique' },
  { cle: 'sensibles', libelle: 'Données sensibles ou hautement personnelles' },
  { cle: 'echelle', libelle: 'Grande échelle' },
  { cle: 'croisement', libelle: 'Croisement de jeux de données' },
  { cle: 'vulnerables', libelle: 'Personnes vulnérables (dont les salariés)' },
  { cle: 'innovant', libelle: 'Usage innovant d’une technologie' },
  { cle: 'exclusion', libelle: 'Traitement qui peut priver d’un droit ou d’un contrat' },
];

export interface ProjetAipd {
  cle: string;
  libelle: string;
  criteres: CritereAipd[];
  /** Le traitement figure dans la liste de la CNIL (délibération n° 2018-327). */
  listeCnil: boolean;
  commentaire: string;
}

export const PROJETS_AIPD: ProjetAipd[] = [
  {
    cle: 'dlp',
    libelle: 'Prévention des fuites de données sur les courriels sortants',
    criteres: ['surveillance', 'vulnerables'],
    listeCnil: true,
    commentaire:
      'La CNIL cite ce type d’outil en exemple dans sa liste : la surveillance constante de l’activité des employés impose une AIPD.',
  },
  {
    cle: 'siem',
    libelle: 'SIEM avec analyse du comportement des utilisateurs',
    criteres: ['evaluation', 'surveillance', 'croisement', 'vulnerables'],
    listeCnil: false,
    commentaire:
      'Quatre critères : l’AIPD est à faire. Selon son réglage, l’outil peut aussi relever de la surveillance constante des employés, donc de la liste.',
  },
  {
    cle: 'infra',
    libelle: 'Supervision de l’infrastructure (processeur, disque, réseau)',
    criteres: [],
    listeCnil: false,
    commentaire: 'Aucun critère tant que l’outil ne suit pas l’activité de personnes.',
  },
];

export type AvisAipd = 'requise' | 'recommandee' | 'a-documenter';

/** Liste de la CNIL : AIPD requise ; deux critères : à mener en pratique ; sinon, justifier son absence. */
export function avisAipd(nbCriteres: number, listeCnil: boolean): AvisAipd {
  if (listeCnil) return 'requise';
  return nbCriteres >= 2 ? 'recommandee' : 'a-documenter';
}

// ---------------------------------------------------------------------------
// 25.8 Pseudonymiser : empreinte sans clé et empreinte à clé
// ---------------------------------------------------------------------------

export const normaliser = (valeur: string) => valeur.trim().toLowerCase();

const enHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((o) => o.toString(16).padStart(2, '0')).join('');

/** SHA-256 de la valeur normalisée, tronqué à 16 caractères hexadécimaux. */
export async function empreinteSansCle(valeur: string): Promise<string> {
  const octets = new TextEncoder().encode(normaliser(valeur));
  return enHex(await crypto.subtle.digest('SHA-256', octets)).slice(0, 16);
}

/** HMAC-SHA-256, même troncature : la fonction `pseudonyme` du livre. */
export async function empreinteACle(valeur: string, cle: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return enHex(await crypto.subtle.sign('HMAC', k, enc.encode(normaliser(valeur)))).slice(0, 16);
}

const PRENOMS = ['marie', 'jean', 'pierre', 'nathalie', 'michel', 'isabelle', 'philippe', 'sophie', 'alain', 'camille', 'nicolas', 'julie', 'thomas', 'lea', 'paul', 'emma', 'louis', 'sarah', 'karim', 'ines'];
const NOMS = ['martin', 'bernard', 'thomas', 'petit', 'robert', 'richard', 'durand', 'dubois', 'moreau', 'laurent', 'simon', 'michel', 'lefebvre', 'leroy', 'roux', 'david', 'bertrand', 'morel', 'garnier', 'girard'];

/** Adresses plausibles qu'un attaquant essaierait pour un domaine : trois formats par couple prénom-nom. */
export function dictionnaire(domaine: string): string[] {
  const d = normaliser(domaine);
  return PRENOMS.flatMap((p) => NOMS.flatMap((n) => [`${p}.${n}@${d}`, `${p[0]}${n}@${d}`, `${p}${n}@${d}`]));
}

/** Recalcule les empreintes du dictionnaire jusqu'à retrouver la cible. */
export async function attaquer(
  cible: string,
  candidats: string[],
  empreinte: (v: string) => Promise<string>,
): Promise<{ trouve: string | null; essais: number }> {
  for (let i = 0; i < candidats.length; i++) {
    if ((await empreinte(candidats[i])) === cible) return { trouve: candidats[i], essais: i + 1 };
  }
  return { trouve: null, essais: candidats.length };
}

/** Temps, en secondes, pour essayer toutes les valeurs d'un espace donné. */
export const dureeForceBrute = (valeurs: number, essaisParSeconde: number) => valeurs / essaisParSeconde;

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

const JOUR = 86_400_000;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Lit « 2027-01-31 » (champ date) ; NaN si la date est illisible ou n'existe pas. */
export function lireDate(saisie: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(saisie.trim());
  if (!m) return NaN;
  const [a, mo, j] = m.slice(1).map(Number);
  const t = Date.UTC(a, mo - 1, j);
  const d = new Date(t);
  return d.getUTCMonth() === mo - 1 && d.getUTCDate() === j ? t : NaN;
}

/** « lundi 1er mars 2027 » */
export function formatDate(t: number): string {
  const d = new Date(t);
  const j = d.getUTCDate();
  return `${JOURS[d.getUTCDay()]} ${j === 1 ? '1er' : j} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Ajoute des mois ; si le quantième n'existe pas à l'arrivée, dernier jour du mois. */
export function ajouterMois(t: number, n: number): number {
  const d = new Date(t);
  const a = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const dernier = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  return Date.UTC(a, m, Math.min(d.getUTCDate(), dernier));
}

export const ajouterJours = (t: number, n: number) => t + n * JOUR;

/** Dimanche de Pâques (algorithme grégorien de Meeus, Jones et Butcher). */
export function paques(annee: number): number {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const s = h + l - 7 * m + 114;
  return Date.UTC(annee, Math.floor(s / 31) - 1, (s % 31) + 1);
}

/** Les onze jours fériés légaux de droit commun (code du travail, art. L. 3133-1). */
export function joursFeries(annee: number): number[] {
  const p = paques(annee);
  const fixes = [[1, 1], [5, 1], [5, 8], [7, 14], [8, 15], [11, 1], [11, 11], [12, 25]].map(([m, j]) => Date.UTC(annee, m - 1, j));
  return [...fixes, p + JOUR, p + 39 * JOUR, p + 50 * JOUR].sort((x, y) => x - y);
}

export function estOuvrable(t: number): boolean {
  const d = new Date(t);
  const js = d.getUTCDay();
  return js !== 0 && js !== 6 && !joursFeries(d.getUTCFullYear()).includes(t);
}

export function jourOuvrableSuivant(t: number): number {
  let x = t;
  while (!estOuvrable(x)) x += JOUR;
  return x;
}

// ---------------------------------------------------------------------------
// 25.10 Échéance d'une demande (RGPD, art. 12.3 ; règlement n° 1182/71, art. 3)
// ---------------------------------------------------------------------------

export interface EcheanceDemande {
  /** Même quantième un mois plus tard, avant report éventuel. */
  brute: number;
  /** Échéance, reportée au jour ouvrable suivant si besoin. */
  echeance: number;
  reportee: boolean;
  /** Avec la prolongation de deux mois, annoncée avant `echeance`. */
  prolongee: number;
  /** Alerte interne : dix jours avant l'échéance. */
  alerte: number;
}

export function echeanceDemande(reception: number): EcheanceDemande {
  const brute = ajouterMois(reception, 1);
  const echeance = jourOuvrableSuivant(brute);
  return {
    brute,
    echeance,
    reportee: echeance !== brute,
    prolongee: jourOuvrableSuivant(ajouterMois(reception, 3)),
    alerte: ajouterJours(echeance, -10),
  };
}

// ---------------------------------------------------------------------------
// 25.9 Documents fiscaux : de six à dix ans (LPF, art. L. 102 B ; loi n° 2026-534, art. 36)
// ---------------------------------------------------------------------------

export const BASCULE_FISCALE = Date.UTC(2027, 0, 1);

export interface ConservationFiscale {
  finSixAns: number;
  fin: number;
  annees: 6 | 10;
  /** Le délai de six ans expire le 1er janvier 2027 : ni avant, ni « après » ce jour. */
  limite: boolean;
}

/** Dix ans si le délai de six ans expire après le 1er janvier 2027 ; six ans sinon. */
export function conservationFiscale(etablissement: number): ConservationFiscale {
  const finSixAns = ajouterMois(etablissement, 72);
  const dix = finSixAns > BASCULE_FISCALE;
  return {
    finSixAns,
    fin: dix ? ajouterMois(etablissement, 120) : finSixAns,
    annees: dix ? 10 : 6,
    limite: finSixAns === BASCULE_FISCALE,
  };
}

// ---------------------------------------------------------------------------
// 25.11 Violations : qui prévenir ?
// ---------------------------------------------------------------------------

export type SuiteViolation = 'aucune' | 'registre' | 'cnil' | 'personnes';

export const SUITES_VIOLATION: { cle: SuiteViolation; libelle: string }[] = [
  { cle: 'aucune', libelle: 'Pas une violation de données' },
  { cle: 'registre', libelle: 'Registre des violations seulement' },
  { cle: 'cnil', libelle: 'Registre et notification à la CNIL' },
  { cle: 'personnes', libelle: 'Registre, CNIL et information des personnes' },
];

export const VIOLATIONS: ElementClassement<SuiteViolation>[] = [
  {
    id: 'portable',
    texte: 'Un ordinateur portable est volé. Son disque est chiffré, la clé n’est pas compromise et les données sont sauvegardées.',
    attendu: 'registre',
    pourquoi: 'Personne ne peut lire les données et rien n’est perdu : le risque est improbable, à condition de pouvoir le justifier par écrit.',
  },
  {
    id: 'sante',
    texte: 'Les dossiers médicaux de 3 000 patients ont été copiés par un attaquant.',
    attendu: 'personnes',
    pourquoi: 'Données de santé, attaquant malveillant, nombre élevé : le risque est élevé pour les personnes.',
  },
  {
    id: 'coupure',
    texte: 'Une coupure de courant rend le fichier clients inaccessible pendant cinq minutes. Rien n’est perdu.',
    attendu: 'registre',
    pourquoi: 'La disponibilité est touchée, donc c’est une violation, mais sans risque vraisemblable pour les personnes.',
  },
  {
    id: 'calcul',
    texte: 'Un serveur de calcul météo tombe en panne. Il ne contient aucune donnée personnelle.',
    attendu: 'aucune',
    pourquoi: 'C’est un incident, pas une violation de données personnelles.',
  },
  {
    id: 'rancongiciel',
    texte: 'Un rançongiciel chiffre le fichier des adhérents (nom, courriel) et les sauvegardes sont inutilisables.',
    attendu: 'cnil',
    acceptes: ['personnes'],
    pourquoi: 'Les données sont perdues, et une copie par l’attaquant est possible : le risque n’est pas improbable. Informer les adhérents dépend de l’évaluation du risque, et se défend ici.',
  },
  {
    id: 'mdp',
    texte: 'La table des comptes d’une boutique (courriels, mots de passe hachés sans sel) circule sur un forum.',
    attendu: 'personnes',
    pourquoi: 'Ces mots de passe seront vite retrouvés et essayés sur d’autres sites : les clients doivent pouvoir les changer.',
  },
];

// ---------------------------------------------------------------------------
// 25.12 Plafonds d'amende (art. 83.4 et 83.5)
// ---------------------------------------------------------------------------

/** Plafond en euros pour une entreprise : le plus élevé du montant fixe et de la part du chiffre d'affaires mondial. */
export function plafondAmende(chiffreAffaires: number, niveau: 'obligations' | 'principes'): number {
  return niveau === 'obligations' ? Math.max(10e6, 0.02 * chiffreAffaires) : Math.max(20e6, 0.04 * chiffreAffaires);
}
