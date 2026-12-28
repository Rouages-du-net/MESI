// Règles et calculs des chapitres 5 à 8 : préventif, dépannage, changements, correctifs (partie II du livre).
//
// Fonctions pures, vérifiées par tests/operations.test.ts (npm test).

import type { ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 5. Maintenance préventive
// ---------------------------------------------------------------------------

export type Strategie = 'systematique' | 'conditionnelle' | 'previsionnelle' | 'rien';
export const STRATEGIES: { cle: Strategie; libelle: string }[] = [
  { cle: 'systematique', libelle: 'À date fixe (systématique)' },
  { cle: 'conditionnelle', libelle: 'Quand une mesure franchit un seuil (conditionnelle)' },
  { cle: 'previsionnelle', libelle: 'D’après une tendance (prévisionnelle)' },
  { cle: 'rien', libelle: 'Attendre la panne' },
];
export const BIENS_A_PROTEGER: ElementClassement<Strategie>[] = [
  { id: 'onduleur', texte: 'Batteries d’onduleur : elles vieillissent, et leur état se mesure mal.', attendu: 'systematique', pourquoi: 'On les remplace tous les quatre ans environ, sans attendre de signe.' },
  { id: 'smart', texte: 'Disque dont les compteurs d’erreurs commencent à monter.', attendu: 'conditionnelle', pourquoi: 'Le compteur qui franchit un seuil déclenche le remplacement.' },
  { id: 'volume', texte: 'Volume qui gagne 1,5 Go par jour, régulièrement.', attendu: 'previsionnelle', pourquoi: 'La courbe donne la date de saturation : on commande avant.' },
  { id: 'ecran', texte: 'Écrans des postes de bureau, avec deux écrans d’avance dans l’armoire.', attendu: 'rien', pourquoi: 'Panne sans gravité, remplacement en cinq minutes : attendre est le bon choix.' },
  { id: 'restauration', texte: 'Sauvegarde dont rien ne signale qu’elle est illisible.', attendu: 'systematique', pourquoi: 'La panne ne se voit qu’en essayant : une restauration d’essai chaque mois.' },
];

/** Contrôle périodique d'une panne qui s'annonce : place laissée pour réagir, en jours, dans le pire cas. */
export function intervalleControle(seuil: number, vitesse: number, toutesLes: number, delaiAction: number) {
  const pf = (100 - seuil) / vitesse;
  const reste = pf - toutesLes;
  return { pf, reste, suffisant: reste >= delaiAction };
}

/** Date de saturation d'un volume, en ligne droite. null s'il ne grossit pas. */
export function saturation(avant: number, aujourdhui: number, jours: number, capacite: number, delai: number) {
  const vitesse = (aujourdhui - avant) / jours;
  if (!(vitesse > 0)) return null;
  const reste = (capacite - aujourdhui) / vitesse;
  return { vitesse, reste, commanderDans: reste - delai, remplissageCommande: (100 * (capacite - delai * vitesse)) / capacite };
}

export interface LignePlan { cle: string; libelle: string; heures: number; fois: number }
/** Travail du prestataire dans le plan de la PME (section 5.6 du livre). */
export const PLAN_PME: LignePlan[] = [
  { cle: 'rapport', libelle: 'Rapport hebdomadaire', heures: 0.5, fois: 52 },
  { cle: 'restauration', libelle: 'Test de restauration', heures: 2, fois: 12 },
  { cle: 'correctifs', libelle: 'Correctifs de sécurité', heures: 1.5, fois: 12 },
  { cle: 'redemarrage', libelle: 'Redémarrage des serveurs', heures: 0.5, fois: 12 },
  { cle: 'journaux', libelle: 'Lecture des journaux de sécurité', heures: 1, fois: 12 },
  { cle: 'versions', libelle: 'Mises à jour de versions', heures: 3.5, fois: 4 },
  { cle: 'audit', libelle: 'Audit de l’infrastructure', heures: 7, fois: 4 },
  { cle: 'pra', libelle: 'Test du plan de reprise', heures: 3.5, fois: 4 },
  { cle: 'majeure', libelle: 'Montée de version majeure', heures: 7, fois: 1 },
];
export const HEURES_PAR_JOUR = 7;
export function chargePlan(lignes: LignePlan[], joursParMois: number) {
  const heures = lignes.reduce((s, l) => s + l.heures * l.fois, 0);
  const jours = heures / HEURES_PAR_JOUR;
  return { heures, jours, reste: joursParMois * 12 - jours };
}

// ---------------------------------------------------------------------------
// 6. Maintenance corrective
// ---------------------------------------------------------------------------

export const CHAINE = ['Poste client', 'DNS', 'Répartiteur', 'Serveur web', 'Application', 'Réserve de connexions', 'Base de données', 'Stockage'];
/** Pannes successives de l'outil (indices dans CHAINE). */
export const PANNES_CHAINE = [5, 2, 7, 0, 4];
export interface Recherche { min: number; max: number; tests: number }
export const RECHERCHE_INITIALE: Recherche = { min: 0, max: CHAINE.length - 1, tests: 0 };
/** Teste si tout fonctionne jusqu'au maillon `k` inclus, et réduit les suspects. */
export function tester(r: Recherche, k: number, panne: number): Recherche {
  return panne > k ? { ...r, min: Math.max(r.min, k + 1), tests: r.tests + 1 } : { ...r, max: Math.min(r.max, k), tests: r.tests + 1 };
}
/** Nombre de tests suffisants pour isoler un élément parmi n, en coupant en deux. */
export const testsNecessaires = (n: number) => Math.ceil(Math.log2(n));

export type ActionDisque = 'rm' | 'lsof' | 'vider' | 'redemarrer' | 'info';
export interface EtatDisque { journal: number; visible: boolean; debug: boolean; heure: number; sortie: string }
export const DISQUE_GO = 100;
export const AUTRES_GO = 60;
export const DISQUE_PLEIN: EtatDisque = { journal: 40, visible: true, debug: true, heure: 0, sortie: 'La partition est pleine. L’application renvoie des erreurs.' };
export const libre = (e: EtatDisque) => DISQUE_GO - AUTRES_GO - e.journal;
export const resolu = (e: EtatDisque) => libre(e) > 0 && !e.debug;
export function agirDisque(e: EtatDisque, a: ActionDisque): EtatDisque {
  switch (a) {
    case 'rm':
      return e.visible
        ? { ...e, visible: false, sortie: 'Le nom a disparu, mais l’application garde le fichier ouvert : aucun espace n’est rendu.' }
        : { ...e, sortie: 'rm : aucun fichier de ce nom.' };
    case 'lsof':
      return { ...e, sortie: e.visible ? 'Aucun fichier supprimé encore ouvert.' : `app  4120  /var/log/conges/app.log (deleted)  ${e.journal} Go` };
    case 'vider':
      return { ...e, journal: 0, sortie: `${e.journal} Go rendus, sans couper le service.` };
    case 'redemarrer':
      return e.visible
        ? { ...e, sortie: 'L’application redémarre et rouvre le même fichier : rien n’est libéré.' }
        : { ...e, journal: 0, visible: true, sortie: `Le fichier supprimé est enfin fermé : ${e.journal} Go rendus. Les utilisateurs ont été coupés un instant.` };
    case 'info':
      return { ...e, debug: false, sortie: 'Le journal ne grossit plus de 2 Go par heure.' };
  }
}

export type Geste = 'garder' | 'eviter';
export const GESTES: { cle: Geste; libelle: string }[] = [
  { cle: 'garder', libelle: 'Bon réflexe' },
  { cle: 'eviter', libelle: 'À éviter' },
];
export const GESTES_DEPANNAGE: ElementClassement<Geste>[] = [
  { id: 'copie', texte: 'Copier l’état du service et les derniers journaux, puis le redémarrer.', attendu: 'garder', pourquoi: 'Le redémarrage efface parfois ce qui aurait expliqué la panne.' },
  { id: 'kill9', texte: 'Lancer kill -9 sur le processus qui consomme le plus.', attendu: 'eviter', pourquoi: 'C’est peut-être la base de données, en pleine écriture. Identifier d’abord, puis kill sans -9.' },
  { id: 'trois', texte: 'Changer trois réglages d’un coup pour aller plus vite.', attendu: 'eviter', pourquoi: 'On ne saura pas lequel a agi, ni lequel remettre en place.' },
  { id: 'retour', texte: 'La panne suit une mise à jour d’une heure : revenir à la version précédente.', attendu: 'garder', pourquoi: 'Le service revient sans attendre d’avoir tout compris.' },
  { id: 'connexions', texte: 'Base saturée : augmenter max_connections et redémarrer.', attendu: 'eviter', pourquoi: 'Tout le monde est coupé, puis la base reçoit encore plus de travail. Chercher qui garde les connexions.' },
  { id: 'heure', texte: 'Noter chaque commande avec l’heure.', attendu: 'garder', pourquoi: 'Ces notes feront la chronologie du retour d’expérience.' },
];

// ---------------------------------------------------------------------------
// 7. Changements et configurations
// ---------------------------------------------------------------------------

export type TypeChangement = 'standard' | 'normal' | 'urgent';
export const TYPES_CHANGEMENT: { cle: TypeChangement; libelle: string }[] = [
  { cle: 'standard', libelle: 'Standard' },
  { cle: 'normal', libelle: 'Normal' },
  { cle: 'urgent', libelle: 'Urgent' },
];
export const CHANGEMENTS: ElementClassement<TypeChangement>[] = [
  { id: 'groupe', texte: 'Ajouter un utilisateur à un groupe, avec la procédure habituelle.', attendu: 'standard', pourquoi: 'Fréquent, sans risque, procédure éprouvée : autorisé d’avance.' },
  { id: 'base', texte: 'Passer la base des commandes de PostgreSQL 15 à 17.', attendu: 'normal', pourquoi: 'Il faut évaluer l’impact et préparer un retour arrière.' },
  { id: 'faille', texte: 'Corriger ce soir une faille que des attaquants exploitent déjà.', attendu: 'urgent', pourquoi: 'Circuit court maintenant, documentation et revue après.' },
  { id: 'retard', texte: 'Livrer vendredi soir une fonction promise à un client, en retard.', attendu: 'normal', pourquoi: 'Un retard n’est pas une urgence technique. Le circuit normal évite une panne le samedi.' },
  { id: 'chaine', texte: 'Déployer par la chaîne automatisée une version relue et testée.', attendu: 'standard', pourquoi: 'Si l’organisation l’a décidé : tests et relecture obligatoires remplacent le comité.' },
];

export type Cran = 0 | 1 | 2;
export const CRANS = ['Faible', 'Moyenne', 'Élevée'];
export type Risque = 'Faible' | 'Moyen' | 'Élevé';
const GRILLE_RISQUE: Risque[][] = [ // [gravité][probabilité]
  ['Faible', 'Faible', 'Moyen'],
  ['Faible', 'Moyen', 'Élevé'],
  ['Moyen', 'Élevé', 'Élevé'],
];
export const AUTORITE: Record<Risque, string> = {
  Faible: 'le chef d’équipe',
  Moyen: 'le responsable d’exploitation et le responsable produit',
  Élevé: 'le comité des changements',
};
export const risque = (gravite: Cran, probabilite: Cran): Risque => GRILLE_RISQUE[gravite][probabilite];

/** « A dépend de B ». Un sous-tableau liste des secours : un seul suffit. */
export const DEPENDANCES: Record<string, (string | string[])[]> = {
  'Site marchand': ['Application web', 'Paiement (prestataire)'],
  'Application web': [['VM web-01', 'VM web-02'], 'Base commandes'],
  'Back-office': ['VM bo-01', 'Base commandes'],
  'Base commandes': ['VM db-01', 'Baie B1'],
  'VM web-01': ['Hôte hv-01'],
  'VM web-02': ['Hôte hv-02'],
  'VM bo-01': ['Hôte hv-01'],
  'VM db-01': ['Hôte hv-02'],
  'Hôte hv-01': ['Baie B1'],
  'Hôte hv-02': ['Baie B1'],
};
export const ELEMENTS = [...new Set([...Object.keys(DEPENDANCES), ...Object.values(DEPENDANCES).flat(2)])];
function propager(depart: string, atteint: (dep: string | string[], vus: Set<string>) => boolean): string[] {
  const vus = new Set([depart]);
  for (let change = true; change; ) {
    change = false;
    for (const [e, deps] of Object.entries(DEPENDANCES)) {
      if (!vus.has(e) && deps.some((d) => atteint(d, vus))) { vus.add(e); change = true; }
    }
  }
  vus.delete(depart);
  return ELEMENTS.filter((e) => vus.has(e));
}
/** Éléments qui dépendent de `e`, directement ou non. */
export const touches = (e: string) => propager(e, (d, v) => [d].flat().some((x) => v.has(x)));
/** Parmi eux, ceux qui s'arrêtent, secours compris. */
export const arretes = (e: string) => propager(e, (d, v) => [d].flat().every((x) => v.has(x)));

export interface Deploiement { id: number; delaiHeures: number; echec: boolean; retablissementMin?: number; reprise: boolean }
/** Dix déploiements en 20 jours ouvrés. `reprise` : déploiement non prévu, fait pour corriger un incident. */
export const DEPLOIEMENTS: Deploiement[] = [
  { id: 1, delaiHeures: 20, echec: false, reprise: false },
  { id: 2, delaiHeures: 26, echec: false, reprise: false },
  { id: 3, delaiHeures: 70, echec: true, retablissementMin: 45, reprise: false },
  { id: 4, delaiHeures: 2, echec: false, reprise: true },
  { id: 5, delaiHeures: 24, echec: false, reprise: false },
  { id: 6, delaiHeures: 18, echec: false, reprise: false },
  { id: 7, delaiHeures: 160, echec: true, retablissementMin: 120, reprise: false },
  { id: 8, delaiHeures: 3, echec: false, reprise: true },
  { id: 9, delaiHeures: 22, echec: false, reprise: false },
  { id: 10, delaiHeures: 30, echec: false, reprise: false },
];
const med = (l: number[]) => { const t = [...l].sort((a, b) => a - b); const m = t.length >> 1; return t.length === 0 ? NaN : t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
export function indicateursDora(l: Deploiement[], jours: number) {
  const echecs = l.filter((d) => d.echec);
  return {
    parSemaine: (l.length / jours) * 5,
    delaiMedian: med(l.map((d) => d.delaiHeures)),
    tauxEchec: (100 * echecs.length) / l.length,
    retablissementMedian: med(echecs.map((d) => d.retablissementMin ?? 0)),
    tauxReprise: (100 * l.filter((d) => d.reprise).length) / l.length,
  };
}

export interface Prevu { id: string; libelle: string; element: string; jour: number }
/** Mois fictif : gel du 20 au 31, liens tirés de DEPENDANCES. */
export const GEL: [number, number] = [20, 31];
export const PREVUS: Prevu[] = [
  { id: 'pg', libelle: 'Montée de version de la base', element: 'Base commandes', jour: 14 },
  { id: 'hote', libelle: 'Remplacement d’une carte réseau', element: 'Hôte hv-02', jour: 14 },
  { id: 'bo', libelle: 'Nouvelle version du back-office', element: 'Back-office', jour: 21 },
  { id: 'paie', libelle: 'Nouveau contrat de paiement', element: 'Paiement (prestataire)', jour: 7 },
];
export function conflits(l: Prevu[]): string[] {
  const r: string[] = [];
  l.forEach((a, i) => {
    if (a.jour >= GEL[0] && a.jour <= GEL[1]) r.push(`${a.libelle} : pendant le gel.`);
    for (const b of l.slice(i + 1)) {
      if (a.jour === b.jour && (a.element === b.element || touches(a.element).includes(b.element) || touches(b.element).includes(a.element))) {
        r.push(`${a.libelle} et ${b.libelle.toLowerCase()} : même jour, sur des éléments liés.`);
      }
    }
  });
  return r;
}

export type ActionKnight = 'retirer' | 'completer' | 'couper';
/** Huit serveurs ; le nouveau code absent d'un serveur y réveille l'ancienne fonction. */
export function serveursKnight(a?: ActionKnight): { nouveau: boolean; emballe: boolean }[] {
  return Array.from({ length: 8 }, (_, i) => {
    const nouveau = a === 'retirer' ? false : a === 'completer' ? true : i < 7;
    return { nouveau, emballe: a !== 'couper' && !nouveau };
  });
}

// ---------------------------------------------------------------------------
// 8. Correctifs
// ---------------------------------------------------------------------------

export type Sigle = 'cve' | 'cvss' | 'epss' | 'kev';
export const SIGLES: { cle: Sigle; libelle: string }[] = [
  { cle: 'cve', libelle: 'CVE' },
  { cle: 'cvss', libelle: 'CVSS' },
  { cle: 'epss', libelle: 'EPSS' },
  { cle: 'kev', libelle: 'KEV' },
];
export const QUESTIONS_SIGLES: ElementClassement<Sigle>[] = [
  { id: 'nom', texte: 'De quelle faille parle-t-on exactement ?', attendu: 'cve', pourquoi: 'Un identifiant unique, le même pour tous.' },
  { id: 'grave', texte: 'Si on l’exploite, est-ce grave ?', attendu: 'cvss', pourquoi: 'Une note de 0 à 10 : la sévérité, pas le risque.' },
  { id: 'bientot', texte: 'Risque-t-elle d’être exploitée dans les 30 jours ?', attendu: 'epss', pourquoi: 'Une probabilité, recalculée chaque jour.' },
  { id: 'deja', texte: 'Des attaquants s’en servent-ils déjà ?', attendu: 'kev', pourquoi: 'Le catalogue des failles dont l’exploitation est avérée.' },
];

export interface Faille { expose: boolean; kev: boolean; automatisable: boolean; total: boolean }
export interface Delai { jours: number | null; traces: boolean }
/** Tableau 1 de la directive BOD 26-04 de la CISA (10 juin 2026). jours null : à la prochaine montée de version. */
export function delaiCorrection({ expose, kev, automatisable, total }: Faille): Delai {
  const d = (jours: number | null, traces = false): Delai => ({ jours, traces });
  if (expose && kev) return automatisable ? d(3, total) : total ? d(3, true) : d(14);
  if (expose) return automatisable ? (total ? d(3) : d(14)) : total ? d(14) : d(60);
  if (kev) return automatisable && total ? d(3, true) : d(14);
  return automatisable ? d(60) : d(null);
}

export const CINQ_FAILLES: (Faille & { id: string; systeme: string; cvss: number })[] = [
  { id: 'A', systeme: 'Serveur de calcul interne', cvss: 9.8, expose: false, kev: false, automatisable: true, total: true },
  { id: 'B', systeme: 'Passerelle VPN', cvss: 8.1, expose: true, kev: true, automatisable: true, total: true },
  { id: 'C', systeme: 'Site vitrine', cvss: 6.5, expose: true, kev: false, automatisable: true, total: false },
  { id: 'D', systeme: 'Outil de tickets interne', cvss: 7.5, expose: false, kev: true, automatisable: false, total: false },
  { id: 'E', systeme: 'Lecteur PDF des postes', cvss: 5.5, expose: false, kev: false, automatisable: false, total: false },
];

/** Jours d'exposition à une attaque en cours ; les deux dates se comptent depuis la publication du correctif. */
export const exposition = (debutAttaques: number, installation: number) => Math.max(0, installation - debutAttaques);

export const VAGUES = [5, 45, 200, 250];
/** Machines touchées par une mise à jour défectueuse, repérée `detection` heures après la première vague. */
export function deploiementVagues(vagues: number[], ecart: number, detection: number) {
  const lancees = vagues.filter((_, i) => i === 0 || i * ecart < detection).length;
  return { touchees: vagues.slice(0, lancees).reduce((a, b) => a + b, 0), lancees, fin: (vagues.length - 1) * ecart };
}

/** Couverture affichée par l'outil et couverture réelle, en %. */
export const couverture = (aJour: number, suivies: number, reelles: number) => ({
  affichee: (100 * aJour) / suivies, reelle: (100 * aJour) / reelles, oubliees: reelles - suivies,
});
