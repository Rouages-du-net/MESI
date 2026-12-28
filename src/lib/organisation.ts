// Règles et calculs des chapitres 3 et 4 : organisation, documentation, engagements de service et
// indicateurs (partie I du livre).
//
// Fonctions pures, vérifiées par tests/organisation.test.ts (npm test).

import type { ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 3.1 Matrice RACI
// ---------------------------------------------------------------------------

export type Lettre = '' | 'R' | 'A' | 'C' | 'I';
export const LETTRES: Lettre[] = ['', 'R', 'A', 'C', 'I'];
export const ROLES = ['Resp. exploitation', 'Admin. systèmes', 'Support', 'Développeurs', 'Métier'];
export interface LigneRaci { activite: string; roles: Lettre[] }

/** Matrice volontairement défectueuse, à corriger dans l'outil. */
export const RACI_A_CORRIGER: LigneRaci[] = [
  { activite: 'Appliquer les correctifs mensuels', roles: ['A', 'R', 'I', 'C', 'I'] },
  { activite: 'Renouveler les certificats', roles: ['A', 'A', '', '', ''] },
  { activite: 'Tester une restauration', roles: ['C', 'C', '', '', 'I'] },
  { activite: 'Traiter un incident de niveau 1', roles: ['', 'C', 'R', '', 'I'] },
];

export function defautsRaci(l: LigneRaci): string[] {
  const n = (x: Lettre) => l.roles.filter((r) => r === x).length;
  const d: string[] = [];
  if (n('A') === 0) d.push('personne n’en rend compte (pas de A)');
  if (n('A') > 1) d.push(`${n('A')} responsables : chacun croira que l’autre s’en occupe`);
  if (n('R') === 0) d.push('personne ne la réalise (pas de R)');
  return d;
}

// Facteur d'autobus
export const PERSONNES = ['Karim', 'Lise', 'Nadia', 'Tom'];
export const SAVOIRS: { service: string; savent: string[] }[] = [
  { service: 'Site web', savent: ['Karim', 'Nadia', 'Tom'] },
  { service: 'Base de données', savent: ['Karim', 'Nadia'] },
  { service: 'Messagerie', savent: ['Lise', 'Tom'] },
  { service: 'Sauvegardes', savent: ['Karim'] },
  { service: 'Pare-feu', savent: ['Karim'] },
  { service: 'Impression', savent: ['Lise'] },
];
export const orphelins = (absents: string[]) => SAVOIRS.filter((s) => s.savent.every((p) => absents.includes(p))).map((s) => s.service);

// ---------------------------------------------------------------------------
// 3.2 Qui fait quoi avec un fournisseur
// ---------------------------------------------------------------------------

export type Modele = 'chez-soi' | 'iaas' | 'paas' | 'saas';
export const MODELES: { cle: Modele; libelle: string }[] = [
  { cle: 'chez-soi', libelle: 'Serveur chez soi' },
  { cle: 'iaas', libelle: 'Machine virtuelle louée (IaaS)' },
  { cle: 'paas', libelle: 'Plateforme gérée (PaaS)' },
  { cle: 'saas', libelle: 'Logiciel en ligne (SaaS)' },
];
export type Qui = 'vous' | 'fournisseur' | 'contrat';
const V: Qui = 'vous', F: Qui = 'fournisseur', K: Qui = 'contrat';
export const PARTAGE: { tache: string; qui: Record<Modele, Qui> }[] = [
  { tache: 'Matériel, électricité, climatisation', qui: { 'chez-soi': V, iaas: F, paas: F, saas: F } },
  { tache: 'Correctifs du système d’exploitation', qui: { 'chez-soi': V, iaas: V, paas: F, saas: F } },
  { tache: 'Correctifs de l’application', qui: { 'chez-soi': V, iaas: V, paas: V, saas: F } },
  { tache: 'Comptes, droits, mots de passe', qui: { 'chez-soi': V, iaas: V, paas: V, saas: V } },
  { tache: 'Sauvegarde de vos données', qui: { 'chez-soi': V, iaas: V, paas: K, saas: K } },
];

// ---------------------------------------------------------------------------
// 3.3 Effectif pour une présence continue
// ---------------------------------------------------------------------------

/** Nombre de personnes pour tenir `postes` postes en permanence (jours et heures couverts). */
export function effectifPresence(o: { heuresParJour: number; joursParSemaine: number; postes: number; heuresAn: number; absencesPct: number }) {
  const aCouvrir = ((o.heuresParJour * o.joursParSemaine * 365) / 7) * o.postes;
  const exact = aCouvrir / (o.heuresAn * (1 - o.absencesPct / 100));
  return { aCouvrir, exact, personnes: Math.ceil(exact - 1e-9) };
}

// ---------------------------------------------------------------------------
// 3.4 Documentation
// ---------------------------------------------------------------------------

export type Doc = 'runbook' | 'schema' | 'fiche' | 'decision' | 'connaissance';
export const DOCS: { cle: Doc; libelle: string }[] = [
  { cle: 'runbook', libelle: 'Runbook' },
  { cle: 'schema', libelle: 'Schéma d’architecture' },
  { cle: 'fiche', libelle: 'Fiche de service' },
  { cle: 'decision', libelle: 'Journal de décisions' },
  { cle: 'connaissance', libelle: 'Base de connaissances' },
];
export const BESOINS_DOC: ElementClassement<Doc>[] = [
  { id: 'nuit', texte: 'À 3 h, l’alerte « disque presque plein » sonne. Que faire, dans quel ordre ?', attendu: 'runbook', pourquoi: 'Des étapes à suivre, avec le résultat attendu.' },
  { id: 'pourquoi', texte: 'Pourquoi n’utilise-t-on pas la dernière version de cette bibliothèque ?', attendu: 'decision', pourquoi: 'La raison, la date, et quand réexaminer ce choix.' },
  { id: 'qui', texte: 'À qui appartient cette application, et qui l’utilise ?', attendu: 'fiche', pourquoi: 'Une page par service : rôle, responsable, contacts.' },
  { id: 'parle', texte: 'Quels serveurs appellent la base des commandes ?', attendu: 'schema', pourquoi: 'De quoi est fait le système, et qui parle à qui.' },
  { id: 'connu', texte: 'Un utilisateur voit l’erreur 0x80. Est-ce déjà arrivé ?', attendu: 'connaissance', pourquoi: 'Symptôme, cause, contournement : le support répond en deux minutes.' },
];

/** Une fiche est à revoir quand l'âge de la dernière revue dépasse la période prévue. */
export function etatRevue(ageJours: number, periodeJours: number): 'a-jour' | 'bientot' | 'depassee' {
  if (ageJours > periodeJours) return 'depassee';
  return ageJours > periodeJours * 0.8 ? 'bientot' : 'a-jour';
}

// ---------------------------------------------------------------------------
// 4.1 Pénalités
// ---------------------------------------------------------------------------

/** Grille du livre : taux de pénalité selon la disponibilité du mois (en %). */
export const GRILLE = [
  { min: 99.9, taux: 0, libelle: '99,9 % ou plus' },
  { min: 99.5, taux: 10, libelle: 'de 99,5 % à moins de 99,9 %' },
  { min: 99, taux: 20, libelle: 'de 99 % à moins de 99,5 %' },
  { min: 0, taux: 30, libelle: 'moins de 99 %' },
];
export function penalite(dispoPct: number, montant: number) {
  const g = GRILLE.find((x) => dispoPct >= x.min) ?? GRILLE[GRILLE.length - 1];
  return { ...g, montant: (montant * g.taux) / 100 };
}

export interface ArretMois { id: string; texte: string; minutes: number; planifie?: boolean }
/** Disponibilité du mois en %, en excluant (ou non) les maintenances annoncées. */
export function disponibiliteMois(arrets: ArretMois[], jours: number, exclure: boolean) {
  const mois = jours * 1440;
  const arret = arrets.filter((a) => !(exclure && a.planifie)).reduce((s, a) => s + a.minutes, 0);
  return { mois, arret, pct: (100 * (mois - arret)) / mois };
}

/** Exercice 4.3 : le mois de mars de la boutique. */
export const MARS: ArretMois[] = [
  { id: 'maj', texte: '05/03 : mise à jour de la base de données', minutes: 150, planifie: true },
  { id: 'disque', texte: '12/03 : disque saturé', minutes: 45 },
  { id: 'ddos', texte: '18/03 : attaque par déni de service', minutes: 75 },
  { id: 'erreur', texte: '25/03 : erreur de manipulation', minutes: 30 },
];

// ---------------------------------------------------------------------------
// 4.5 Indicateurs
// ---------------------------------------------------------------------------

export function moyenne(xs: number[]) {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
export function mediane(xs: number[]) {
  const t = [...xs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}
export const DUREES_MOIS = [10, 12, 15, 18, 20, 25, 30, 480];

export type Garde = 'reouverture' | 'utile' | 'enquete' | 'pire' | 'restauration' | 'inventaire';
export const GARDES: { cle: Garde; libelle: string }[] = [
  { cle: 'reouverture', libelle: 'Taux de réouverture' },
  { cle: 'utile', libelle: 'Délai de la première action utile' },
  { cle: 'enquete', libelle: 'Enquête auprès des utilisateurs' },
  { cle: 'pire', libelle: 'Médiane et pire cas' },
  { cle: 'restauration', libelle: 'Restaurations réussies' },
  { cle: 'inventaire', libelle: 'Part du parc inventorié' },
];
export const CONTOURNEMENTS: ElementClassement<Garde>[] = [
  { id: 'fermes', texte: 'Nombre de tickets fermés : on ferme vite, et l’on rouvrira plus tard', attendu: 'reouverture', pourquoi: 'Un ticket rouvert n’était pas résolu.' },
  { id: 'reponse', texte: 'Délai de première réponse : un robot répond « bien reçu » en deux secondes', attendu: 'utile', pourquoi: 'Seule compte la réponse qui fait avancer.' },
  { id: 'incidents', texte: 'Nombre d’incidents : l’équipe ne les déclare plus', attendu: 'enquete', pourquoi: 'Les utilisateurs, eux, s’en souviennent.' },
  { id: 'mttr', texte: 'Durée moyenne de rétablissement : on déclare beaucoup de petits incidents', attendu: 'pire', pourquoi: 'La moyenne se dilue, pas le pire cas.' },
  { id: 'sauvegardes', texte: 'Sauvegardes réussies : la tâche s’est terminée sans erreur', attendu: 'restauration', pourquoi: 'Une sauvegarde jamais relue ne prouve rien.' },
  { id: 'correctifs', texte: 'Correctifs appliqués : les serveurs difficiles ont été retirés de la liste', attendu: 'inventaire', pourquoi: '100 % de la moitié du parc, c’est 50 %.' },
];

export type Lecteur = 'equipe' | 'utilisateurs' | 'metier' | 'direction';
export const LECTEURS: { cle: Lecteur; libelle: string }[] = [
  { cle: 'equipe', libelle: 'L’équipe' },
  { cle: 'utilisateurs', libelle: 'Les utilisateurs' },
  { cle: 'metier', libelle: 'Un responsable métier' },
  { cle: 'direction', libelle: 'La direction' },
];
export const MESSAGES: ElementClassement<Lecteur>[] = [
  { id: 'coupure', texte: '« Le site sera coupé mardi de 21 h à 21 h 30. »', attendu: 'utilisateurs', pourquoi: 'Ce qui les touche, quand, et rien d’autre.' },
  { id: 'budget', texte: '« La base ne sera plus maintenue en novembre. Nous demandons 12 000 € pour migrer avant. »', attendu: 'direction', pourquoi: 'Un risque, une date, un montant, une décision à prendre.' },
  { id: 'pool', texte: '« Le nombre de connexions atteint 85 % du maximum chaque matin à 9 h. »', attendu: 'equipe', pourquoi: 'Un fait technique, sur lequel agir demain.' },
  { id: 'commandes', texte: '« Votre service a tenu : 58 minutes d’arrêt sur 223 autorisées. Une version arrive en juin. »', attendu: 'metier', pourquoi: 'L’engagement sur son service, et la suite.' },
];

/** Exercice 4.7 : le rapport de juin. */
export const JUIN = { jours: 30, annonce: 99.95, urgentes: [90, 90, 90] };
export function rapportJuin() {
  const mois = JUIN.jours * 1440;
  const reconnu = mois * (1 - JUIN.annonce / 100);
  const reel = reconnu + JUIN.urgentes.reduce((s, x) => s + x, 0);
  return { mois, reconnu, reel, pct: (100 * (mois - reel)) / mois, autorise: mois * 0.005 };
}
