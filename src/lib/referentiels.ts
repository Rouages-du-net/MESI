// Règles et calculs du chapitre 27 : normes, certifications et réglementations (partie VII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/referentiels.test.ts (npm test).
//
// Ces outils illustrent des règles de droit : ils ne remplacent pas l'avis d'un juriste.

import { ajouterMois, type ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 27.1 Loi, contrat ou choix
// ---------------------------------------------------------------------------

export type Nature = 'loi' | 'contrat' | 'choix';

export const NATURES: { cle: Nature; libelle: string }[] = [
  { cle: 'loi', libelle: 'Obligation légale' },
  { cle: 'contrat', libelle: 'Exigence d’un contrat' },
  { cle: 'choix', libelle: 'Choix de l’entreprise' },
];

export const EXIGENCES_A_CLASSER: ElementClassement<Nature>[] = [
  {
    id: 'hds',
    texte: 'Vous administrez les serveurs du dossier patient d’une clinique : il vous faut la certification HDS.',
    attendu: 'loi',
    pourquoi: 'Une certification est d’ordinaire volontaire. Ici, le code de la santé publique l’exige.',
  },
  {
    id: 'pci',
    texte: 'Votre banque vous demande de respecter PCI DSS pour accepter les cartes.',
    attendu: 'contrat',
    pourquoi: 'PCI DSS est un référentiel privé. Il s’impose par le contrat avec la banque.',
  },
  {
    id: 'iso',
    texte: 'La direction décide de viser le certificat ISO/IEC 27001 pour mieux répondre aux appels d’offres.',
    attendu: 'choix',
    pourquoi: 'Aucun texte ni client ne l’impose ici. Une fois promis dans un contrat, le certificat deviendrait une obligation.',
  },
  {
    id: 'dora',
    texte: 'Un établissement de paiement déclare un incident informatique majeur à l’ACPR.',
    attendu: 'loi',
    pourquoi: 'DORA est un règlement européen : il s’applique directement aux entités financières.',
  },
  {
    id: 'dora-prestataire',
    texte: 'Ce même établissement ajoute un droit d’audit au contrat de son infogérant.',
    attendu: 'contrat',
    pourquoi: 'Pour l’infogérant, l’exigence arrive par le contrat. C’est son client qui est soumis à DORA.',
  },
  {
    id: 'soc2',
    texte: 'Un client américain conditionne sa commande à un rapport SOC 2 de type II.',
    attendu: 'contrat',
    pourquoi: 'Aucune loi ne l’exige. Sans rapport, pas de commande.',
  },
];

// ---------------------------------------------------------------------------
// 27.2 Annexe A d'ISO/IEC 27001:2022
// ---------------------------------------------------------------------------

/** Nombre de mesures par thème (5 : organisationnelles, 6 : personnes, 7 : physiques, 8 : technologiques). */
export const THEMES_ANNEXE_A = [
  { numero: 5, mesures: 37 },
  { numero: 6, mesures: 8 },
  { numero: 7, mesures: 14 },
  { numero: 8, mesures: 34 },
];

export type MesureIso = '5.30' | '8.2' | '8.8' | '8.13' | '8.15' | '8.17' | '8.32';

export const MESURES_ISO: { cle: MesureIso; libelle: string }[] = [
  { cle: '5.30', libelle: '5.30 Continuité informatique' },
  { cle: '8.2', libelle: '8.2 Accès privilégiés' },
  { cle: '8.8', libelle: '8.8 Vulnérabilités techniques' },
  { cle: '8.13', libelle: '8.13 Sauvegarde' },
  { cle: '8.15', libelle: '8.15 Journalisation' },
  { cle: '8.17', libelle: '8.17 Horloges' },
  { cle: '8.32', libelle: '8.32 Changements' },
];

export const PREUVES_ISO: ElementClassement<MesureIso>[] = [
  { id: 'restauration', texte: 'Procès-verbal de restauration de la base de facturation, daté, avec la durée et les écarts', attendu: '8.13', pourquoi: 'Une sauvegarde se prouve par une restauration réussie.' },
  { id: 'comptes', texte: 'Compte rendu de la revue des comptes administrateurs, avec les comptes supprimés', attendu: '8.2', pourquoi: 'L’auditeur demandera aussi la date de la revue précédente.' },
  { id: 'ntp', texte: 'Courbe du décalage d’heure des serveurs sur trois mois', attendu: '8.17', pourquoi: 'Sans heure commune, la chronologie d’un incident n’a pas de valeur.' },
  { id: 'ticket', texte: 'Ticket avec analyse de risque, approbation et plan de retour arrière', attendu: '8.32', pourquoi: 'Le ticket du travail quotidien est la preuve. Rien à fabriquer.' },
  { id: 'scan', texte: 'Tableau des failles critiques ouvertes, avec délais et exceptions validées', attendu: '8.8', pourquoi: 'Une exception est acceptable si quelqu’un l’a décidée, par écrit, pour un temps limité.' },
  { id: 'collecteur', texte: 'Liste des personnes qui peuvent lire et effacer les journaux centralisés', attendu: '8.15', pourquoi: 'Un journal que l’administrateur contrôlé peut effacer prouve peu.' },
  { id: 'exercice', texte: 'Compte rendu d’un exercice de bascule vers le site de secours', attendu: '5.30', pourquoi: 'Le numéro commence par 5 : c’est une mesure d’organisation, même si le geste est technique.' },
];

// ---------------------------------------------------------------------------
// 27.2 Cycle de certification
// ---------------------------------------------------------------------------

export interface CycleCertificat {
  surveillance1: number;
  surveillance2: number;
  expiration: number;
}

/** Certificat de trois ans, avec un audit de surveillance dans chacune des deux premières années. */
export function cycleCertificat(delivre: number): CycleCertificat {
  return { surveillance1: ajouterMois(delivre, 12), surveillance2: ajouterMois(delivre, 24), expiration: ajouterMois(delivre, 36) };
}

// ---------------------------------------------------------------------------
// 27.3 SOC 2 de type II : la preuve doit couvrir toute la période
// ---------------------------------------------------------------------------

/** Trimestres sans revue, donc exceptions du rapport. */
export function exceptionsType2(revues: boolean[]): number[] {
  return revues.flatMap((faite, i) => (faite ? [] : [i + 1]));
}

// ---------------------------------------------------------------------------
// 27.4 Activités HDS (code de la santé publique, art. R. 1111-9)
// ---------------------------------------------------------------------------

export type ActiviteHds = '1' | '2' | '3' | '4' | '5' | '6' | 'aucune';

export const ACTIVITES_HDS: { cle: ActiviteHds; libelle: string }[] = [
  { cle: '1', libelle: '1. Sites physiques' },
  { cle: '2', libelle: '2. Infrastructure matérielle' },
  { cle: '3', libelle: '3. Infrastructure virtuelle' },
  { cle: '4', libelle: '4. Plateforme d’hébergement' },
  { cle: '5', libelle: '5. Administration et exploitation' },
  { cle: '6', libelle: '6. Sauvegarde' },
  { cle: 'aucune', libelle: 'Pas de certification HDS' },
];

export const SITUATIONS_HDS: ElementClassement<ActiviteHds>[] = [
  { id: 'salles', texte: 'Fournir les salles, l’énergie et la climatisation où tournent les serveurs d’un hébergeur de dossiers patients', attendu: '1', pourquoi: 'Le propriétaire des salles est certifié pour les salles, pas pour ce qui tourne dedans.' },
  { id: 'vm', texte: 'Louer à un éditeur les machines virtuelles de son logiciel de soins', attendu: '3', pourquoi: 'C’est le cas d’un fournisseur d’infrastructure en nuage.' },
  { id: 'infogerance', texte: 'Administrer à distance les serveurs du dossier patient d’une clinique', attendu: '5', pourquoi: 'Même si les serveurs et les salles appartiennent à quelqu’un d’autre.' },
  { id: 'coffre', texte: 'Vendre à des cabinets une sauvegarde externalisée de leurs dossiers', attendu: '6', pourquoi: 'Depuis 2026, l’activité mentionne aussi l’archivage électronique.' },
  { id: 'hopital', texte: 'Un hôpital exploite ses propres serveurs, dans ses propres salles', attendu: 'aucune', pourquoi: 'L’obligation vise l’hébergement pour le compte d’un tiers. Le RGPD, lui, s’applique.' },
  { id: 'developpement', texte: 'Développer un logiciel de soins, installé et exploité par l’hôpital, sans accès aux données', attendu: 'aucune', pourquoi: 'Écrire un logiciel n’est pas héberger. Un accès de maintenance changerait l’analyse.' },
];

// ---------------------------------------------------------------------------
// 27.6 NIS 2 : catégorie et plafond d'amende (règle générale)
// ---------------------------------------------------------------------------

export type SecteurNis2 = 'annexe1' | 'annexe2' | 'autre';
export type CategorieNis2 = 'essentielle' | 'importante' | 'hors-champ';
export type Taille = 'grande' | 'moyenne' | 'petite';

export const SECTEURS_NIS2: { cle: string; libelle: string; annexe: SecteurNis2 }[] = [
  { cle: 'energie', libelle: 'Énergie', annexe: 'annexe1' },
  { cle: 'transports', libelle: 'Transports', annexe: 'annexe1' },
  { cle: 'banque', libelle: 'Banque', annexe: 'annexe1' },
  { cle: 'marches', libelle: 'Infrastructures des marchés financiers', annexe: 'annexe1' },
  { cle: 'sante', libelle: 'Santé', annexe: 'annexe1' },
  { cle: 'eau', libelle: 'Eau potable', annexe: 'annexe1' },
  { cle: 'eaux-usees', libelle: 'Eaux usées', annexe: 'annexe1' },
  { cle: 'numerique', libelle: 'Infrastructure numérique', annexe: 'annexe1' },
  { cle: 'tic', libelle: 'Services informatiques aux entreprises', annexe: 'annexe1' },
  { cle: 'administration', libelle: 'Administration publique', annexe: 'annexe1' },
  { cle: 'espace', libelle: 'Espace', annexe: 'annexe1' },
  { cle: 'poste', libelle: 'Services postaux', annexe: 'annexe2' },
  { cle: 'dechets', libelle: 'Gestion des déchets', annexe: 'annexe2' },
  { cle: 'chimie', libelle: 'Chimie', annexe: 'annexe2' },
  { cle: 'alimentation', libelle: 'Alimentation', annexe: 'annexe2' },
  { cle: 'fabrication', libelle: 'Fabrication', annexe: 'annexe2' },
  { cle: 'fournisseurs', libelle: 'Fournisseurs numériques', annexe: 'annexe2' },
  { cle: 'recherche', libelle: 'Recherche', annexe: 'annexe2' },
  { cle: 'autre', libelle: 'Autre secteur', annexe: 'autre' },
];

/** Montants en millions d'euros. L'effectif suffit ; à défaut, il faut dépasser LES DEUX seuils financiers. */
export function taille(effectif: number, ca: number, bilan: number): Taille {
  if (effectif >= 250 || (ca > 50 && bilan > 43)) return 'grande';
  if (effectif >= 50 || (ca > 10 && bilan > 10)) return 'moyenne';
  return 'petite';
}

export function categorieNis2(annexe: SecteurNis2, t: Taille): CategorieNis2 {
  if (annexe === 'autre' || t === 'petite') return 'hors-champ';
  return annexe === 'annexe1' && t === 'grande' ? 'essentielle' : 'importante';
}

/** Plafond d'amende en M€ : le plus élevé d'un montant fixe et d'une part du chiffre d'affaires mondial. */
export function plafondNis2(categorie: CategorieNis2, caMondial: number): number {
  if (categorie === 'hors-champ') return 0;
  return categorie === 'essentielle' ? Math.max(10, (caMondial * 2) / 100) : Math.max(7, (caMondial * 1.4) / 100);
}

export const EXEMPLES_NIS2 = [
  { libelle: 'Infogérant, 80 salariés', secteur: 'tic', effectif: 80, ca: 12, bilan: 6 },
  { libelle: 'Distributeur d’énergie', secteur: 'energie', effectif: 1200, ca: 900, bilan: 700 },
  { libelle: 'Laiterie, 300 salariés', secteur: 'alimentation', effectif: 300, ca: 110, bilan: 60 },
  { libelle: 'Éditeur de santé, 45 salariés', secteur: 'tic', effectif: 45, ca: 7, bilan: 4 },
];

// ---------------------------------------------------------------------------
// 27.9 Quels référentiels pour quelle activité ?
// ---------------------------------------------------------------------------

export type Situation =
  | 'personnelles' | 'financiere' | 'prestataire-finance' | 'sante' | 'cartes' | 'produit'
  | 'nis2' | 'client-nis2' | 'public' | 'nuage-etat' | 'preuve' | 'us';

export interface ReferentielApplicable {
  nom: string;
  nature: Nature;
  pourquoi: string;
}

export const SITUATIONS: { cle: Situation; libelle: string; resultat: ReferentielApplicable }[] = [
  { cle: 'personnelles', libelle: 'Traiter des données personnelles', resultat: { nom: 'RGPD', nature: 'loi', pourquoi: 'comme responsable, sous-traitant, ou les deux (chapitre 25)' } },
  { cle: 'sante', libelle: 'Héberger ou administrer des données de santé pour un tiers', resultat: { nom: 'HDS', nature: 'loi', pourquoi: 'certification exigée par le code de la santé publique' } },
  { cle: 'financiere', libelle: 'Être une banque, un assureur, un établissement de paiement', resultat: { nom: 'DORA', nature: 'loi', pourquoi: 'règlement européen, applicable depuis le 17 janvier 2025' } },
  { cle: 'nis2', libelle: 'Être une moyenne ou une grande entreprise dans un secteur de NIS 2', resultat: { nom: 'NIS 2', nature: 'loi', pourquoi: 'loi française du 23 décembre 2026 ; les décrets sont attendus' } },
  { cle: 'produit', libelle: 'Vendre un logiciel à installer ou un objet connecté', resultat: { nom: 'Cyber Resilience Act', nature: 'loi', pourquoi: 'signalement depuis le 11 septembre 2026, le reste le 11 décembre 2027' } },
  { cle: 'public', libelle: 'Offrir un service en ligne au public', resultat: { nom: 'Accessibilité', nature: 'loi', pourquoi: 'selon l’organisme, sa taille et le service (chapitre 26)' } },
  { cle: 'cartes', libelle: 'Accepter les paiements par carte', resultat: { nom: 'PCI DSS', nature: 'contrat', pourquoi: 'par la banque ; périmètre très réduit si le paiement est redirigé' } },
  { cle: 'prestataire-finance', libelle: 'Travailler pour une entité financière', resultat: { nom: 'Clauses DORA', nature: 'contrat', pourquoi: 'audit, niveaux de service, aide en cas d’incident, sortie' } },
  { cle: 'client-nis2', libelle: 'Fournir une entité soumise à NIS 2', resultat: { nom: 'Clauses NIS 2', nature: 'contrat', pourquoi: 'elle doit maîtriser la sécurité de ses fournisseurs' } },
  { cle: 'us', libelle: 'Vendre un service à des clients nord-américains', resultat: { nom: 'SOC 2', nature: 'contrat', pourquoi: 'rapport souvent demandé avant la commande' } },
  { cle: 'nuage-etat', libelle: 'Héberger en nuage des données sensibles de l’État', resultat: { nom: 'SecNumCloud', nature: 'loi', pourquoi: 'la loi SREN fixe des critères, attestés par cette qualification ou une équivalente' } },
  { cle: 'preuve', libelle: 'Vouloir prouver sa maîtrise de la sécurité', resultat: { nom: 'ISO/IEC 27001', nature: 'choix', pourquoi: 'reconnue partout, et base de la certification HDS' } },
];

const ORDRE: Nature[] = ['loi', 'contrat', 'choix'];

/** Référentiels applicables, obligations légales d'abord. HDS suppose un certificat ISO/IEC 27001. */
export function referentielsApplicables(choix: Situation[]): ReferentielApplicable[] {
  const res = SITUATIONS.filter((s) => choix.includes(s.cle)).map((s) => s.resultat);
  if (choix.includes('sante')) {
    const sans = res.filter((r) => r.nom !== 'ISO/IEC 27001');
    sans.push({ nom: 'ISO/IEC 27001', nature: 'loi', pourquoi: 'le référentiel HDS exige ce certificat sur le même périmètre' });
    return trier(sans);
  }
  return trier(res);
}
const trier = (r: ReferentielApplicable[]) => [...r].sort((a, b) => ORDRE.indexOf(a.nature) - ORDRE.indexOf(b.nature));

export const EXEMPLES_ACTIVITE: { libelle: string; choix: Situation[] }[] = [
  { libelle: 'Boutique en ligne', choix: ['personnelles', 'public', 'cartes'] },
  { libelle: 'Éditeur de logiciel de soins', choix: ['personnelles', 'sante', 'produit', 'client-nis2'] },
  { libelle: 'Banque en ligne', choix: ['personnelles', 'financiere', 'public', 'cartes', 'produit'] },
  { libelle: 'Industriel, 400 salariés', choix: ['personnelles', 'nis2', 'preuve'] },
];
