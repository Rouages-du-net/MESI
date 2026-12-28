// Règles et calculs des chapitres 1 et 2 : introduction et types de maintenance (partie I du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/introduction.test.ts (npm test).

import type { ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 1.2 Ce qui arrive à un serveur auquel personne ne touche
// ---------------------------------------------------------------------------

export interface Echeance {
  mois: number;
  cause: string;
  effet: string;
  prevention: string;
}

/** Scénario fictif : serveur web installé au mois 0, puis laissé seul pendant cinq ans. */
export const SERVEUR_OUBLIE: Echeance[] = [
  { mois: 1, cause: 'Des failles sont publiées pour les logiciels installés', effet: 'Le serveur devient vulnérable, sans que rien ne se voie.', prevention: 'Correctifs de sécurité' },
  { mois: 7, cause: 'Le certificat, valable 200 jours, expire', effet: 'Les navigateurs affichent un avertissement à chaque visiteur.', prevention: 'Renouvellement automatique et alerte' },
  { mois: 12, cause: 'Le nom de domaine, réservé pour un an, arrive à échéance', effet: 'Site et messagerie injoignables. Un tiers peut racheter le nom.', prevention: 'Renouvellement automatique, adresse de contact à jour' },
  { mois: 20, cause: 'Les journaux et les données remplissent le disque', effet: 'La base refuse d’écrire, le site renvoie des erreurs.', prevention: 'Rotation des journaux, prévision du remplissage' },
  { mois: 26, cause: 'La personne qui l’a installé quitte l’organisation', effet: 'Plus personne ne connaît le mot de passe ni les réglages.', prevention: 'Documentation, second administrateur' },
  { mois: 34, cause: 'Le prestataire de paiement supprime l’ancienne version de son interface', effet: 'Plus aucune commande ne passe.', prevention: 'Veille, maintenance adaptative' },
  { mois: 48, cause: 'La batterie de l’onduleur est en fin de vie', effet: 'À la première coupure, arrêt brutal et risque de données corrompues.', prevention: 'Remplacement programmé' },
  { mois: 60, cause: 'Le système d’exploitation n’est plus maintenu', effet: 'Plus aucun correctif : il faut tout migrer d’un coup.', prevention: 'Suivi des fins de support' },
];

/** Événements déjà survenus après un nombre de mois donné. */
export const survenus = (mois: number, e: Echeance[] = SERVEUR_OUBLIE) => e.filter((x) => x.mois <= mois);

/** Durée maximale d'un certificat TLS public, par date d'émission (CA/Browser Forum, SC-081v3). */
export const DUREES_CERTIFICAT = [
  { depuis: 'avant le 15 mars 2026', jours: 398 },
  { depuis: 'à partir du 15 mars 2026', jours: 200 },
  { depuis: 'à partir du 15 mars 2027', jours: 100 },
  { depuis: 'à partir du 15 mars 2029', jours: 47 },
];

/** Renouvellements par an si l'on renouvelle quand il reste `marge` jours. */
export function renouvellementsParAn(duree: number, marge: number): number {
  return duree > marge ? 365 / (duree - marge) : Infinity;
}

// ---------------------------------------------------------------------------
// 1.3 Coût d'un arrêt
// ---------------------------------------------------------------------------

export interface HypothesesArret {
  /** Chiffre d'affaires moyen par jour, en euros. */
  caJour: number;
  /** Activité à l'heure de la panne, rapportée à la moyenne (1 = moyenne). */
  intensite: number;
  heures: number;
  /** Part des clients qui reviennent plus tard, en %. */
  reportPct: number;
  margePct: number;
  personnes: number;
  /** Part du travail bloquée, en %. */
  blocagePct: number;
  coutHoraire: number;
  rattrapage: number;
  penalites: number;
}

export const ARRET_BOUTIQUE: HypothesesArret = {
  caJour: 240_000, intensite: 2, heures: 2, reportPct: 25, margePct: 30,
  personnes: 20, blocagePct: 50, coutHoraire: 30, rattrapage: 270, penalites: 0,
};

export function coutArret(h: HypothesesArret) {
  const ventesPrevues = (h.caJour / 24) * h.intensite * h.heures;
  const ventesPerdues = ventesPrevues * (1 - h.reportPct / 100);
  const marge = ventesPerdues * (h.margePct / 100);
  const salaires = h.personnes * (h.blocagePct / 100) * h.coutHoraire * h.heures;
  return { ventesPrevues, ventesPerdues, marge, salaires, total: marge + salaires + h.rattrapage + h.penalites };
}

// ---------------------------------------------------------------------------
// 1.4 Coût complet
// ---------------------------------------------------------------------------

export interface Solution {
  achat: number;
  abonnementAn: number;
  hebergementAn: number;
  /** Heures d'administration par mois. */
  heuresMois: number;
  sortie: number;
}
export const SUR_SERVEUR: Solution = { achat: 4000, abonnementAn: 0, hebergementAn: 600, heuresMois: 4, sortie: 500 };
export const EN_LIGNE: Solution = { achat: 500, abonnementAn: 3000, hebergementAn: 0, heuresMois: 0.5, sortie: 1000 };

export function coutComplet(s: Solution, annees: number, coutHeure: number) {
  const temps = s.heuresMois * 12 * coutHeure * annees;
  const total = s.achat + (s.abonnementAn + s.hebergementAn) * annees + temps + s.sortie;
  return { temps, total };
}

/** Heures par mois sur le serveur pour lesquelles les deux solutions coûtent autant. */
export function heuresEquilibre(annees: number, coutHeure: number): number {
  const sansTemps = coutComplet({ ...SUR_SERVEUR, heuresMois: 0 }, annees, coutHeure).total;
  return (coutComplet(EN_LIGNE, annees, coutHeure).total - sansTemps) / (12 * annees * coutHeure);
}

// ---------------------------------------------------------------------------
// 1.5 Exploitation, maintenance, projets
// ---------------------------------------------------------------------------

export type Activite = 'exploitation' | 'maintenance' | 'projet';
export const ACTIVITES: { cle: Activite; libelle: string }[] = [
  { cle: 'exploitation', libelle: 'Exploitation' },
  { cle: 'maintenance', libelle: 'Maintenance' },
  { cle: 'projet', libelle: 'Projet' },
];
export const TACHES: ElementClassement<Activite>[] = [
  { id: 'compte', texte: 'Créer le compte d’une nouvelle collègue', attendu: 'exploitation', pourquoi: 'Une tâche courante, qui ne modifie pas le système lui-même.' },
  { id: 'correctifs', texte: 'Installer les correctifs de sécurité du mois', attendu: 'maintenance', pourquoi: 'On modifie le système pour le garder en état.' },
  { id: 'intranet', texte: 'Mettre en place un nouvel intranet', attendu: 'projet', pourquoi: 'On construit du nouveau, avec un début et une fin. Ensuite, il faudra l’exploiter et le maintenir.' },
  { id: 'controle', texte: 'Vérifier chaque matin que la sauvegarde a réussi', attendu: 'exploitation', pourquoi: 'On surveille le fonctionnement quotidien.' },
  { id: 'disque', texte: 'Remplacer un disque en panne', attendu: 'maintenance', pourquoi: 'On rétablit le bien dans un état où il remplit sa fonction.' },
  { id: 'support', texte: 'Migrer la base avant sa fin de support', attendu: 'maintenance', pourquoi: 'Maintenance adaptative. On la conduit souvent comme un petit projet, avec un budget et une date.' },
];

/**
 * Temps récurrent d'une équipe au fil des trimestres : chaque projet livré ajoute des heures de
 * récurrent, et un projet n'est livré que s'il reste assez de temps.
 */
export function chargeRecurrente(o: { capacite: number; depart: number; parProjet: number; effortProjet: number; trimestres: number }) {
  const lignes: { trimestre: number; recurrent: number; disponible: number; projets: number }[] = [];
  let recurrent = o.depart;
  for (let t = 1; t <= o.trimestres; t++) {
    const disponible = Math.max(0, o.capacite - recurrent);
    const projets = Math.floor(disponible / o.effortProjet);
    lignes.push({ trimestre: t, recurrent, disponible, projets });
    recurrent = Math.min(o.capacite, recurrent + projets * o.parProjet);
  }
  return lignes;
}

// ---------------------------------------------------------------------------
// 2. Types de maintenance
// ---------------------------------------------------------------------------

export type Mot = 'defaillance' | 'panne' | 'ni';
export const MOTS: { cle: Mot; libelle: string }[] = [
  { cle: 'defaillance', libelle: 'Défaillance (événement)' },
  { cle: 'panne', libelle: 'Panne (état)' },
  { cle: 'ni', libelle: 'Ni l’une ni l’autre' },
];
export const SITUATIONS_MOTS: ElementClassement<Mot>[] = [
  { id: 'lache', texte: 'À 3 h 12, l’alimentation du serveur cesse de fonctionner', attendu: 'defaillance', pourquoi: 'C’est un instant : le bien perd son aptitude.' },
  { id: 'attente', texte: 'De 3 h 12 à 9 h 40, le serveur attend une alimentation de rechange', attendu: 'panne', pourquoi: 'C’est un état, qui dure jusqu’au remplacement.' },
  { id: 'arret', texte: 'Le serveur est arrêté dimanche pour ajouter de la mémoire', attendu: 'ni', pourquoi: 'Une action programmée n’est pas une panne au sens de la NF EN 13306.' },
  { id: 'courant', texte: 'Le serveur est éteint : le quartier n’a plus de courant', attendu: 'ni', pourquoi: 'Il manque une ressource externe. Le serveur, lui, est apte à fonctionner.' },
];

export type TypeBien = 'systematique' | 'conditionnelle' | 'previsionnelle' | 'urgence' | 'differee' | 'amelioration' | 'modification';
export const TYPES_BIEN: { cle: TypeBien; libelle: string }[] = [
  { cle: 'systematique', libelle: 'Préventive systématique' },
  { cle: 'conditionnelle', libelle: 'Préventive conditionnelle' },
  { cle: 'previsionnelle', libelle: 'Préventive prévisionnelle' },
  { cle: 'urgence', libelle: 'Corrective d’urgence' },
  { cle: 'differee', libelle: 'Corrective différée' },
  { cle: 'amelioration', libelle: 'Amélioration' },
  { cle: 'modification', libelle: 'Modification (hors maintenance)' },
];
export const INTERVENTIONS_BIEN: ElementClassement<TypeBien>[] = [
  { id: 'batterie', texte: 'Changer les batteries de l’onduleur tous les quatre ans, quel que soit leur état', attendu: 'systematique', pourquoi: 'Le calendrier décide, pas l’état.' },
  { id: 'smart', texte: 'Changer un disque dont les secteurs réalloués augmentent', attendu: 'conditionnelle', pourquoi: 'L’état mesuré décide. Le disque marche encore.' },
  { id: 'tendance', texte: 'Commander des disques : au rythme actuel, le volume sera plein dans sept semaines', attendu: 'previsionnelle', pourquoi: 'On agit sur une prévision de l’évolution.' },
  { id: 'alim', texte: 'Remplacer à 3 h du matin l’unique alimentation d’un serveur critique, qui vient de lâcher', attendu: 'urgence', pourquoi: 'Panne aux conséquences inacceptables : exécution sans délai.' },
  { id: 'raid', texte: 'Remplacer le lendemain un disque tombé en panne dans une grappe RAID 6', attendu: 'differee', pourquoi: 'La redondance permet d’attendre.' },
  { id: 'alim2', texte: 'Ajouter une deuxième alimentation au serveur', attendu: 'amelioration', pourquoi: 'Plus fiable, sans changer sa fonction.' },
  { id: 'fonction', texte: 'Transformer un serveur de fichiers en serveur de bases de données', attendu: 'modification', pourquoi: 'Sa fonction change. La norme précise que ce n’est pas de la maintenance.' },
];

export type TypeLogiciel = 'corrective' | 'preventive' | 'adaptative' | 'perfective' | 'additive';
export const TYPES_LOGICIEL: { cle: TypeLogiciel; libelle: string }[] = [
  { cle: 'corrective', libelle: 'Corrective' },
  { cle: 'preventive', libelle: 'Préventive' },
  { cle: 'adaptative', libelle: 'Adaptative' },
  { cle: 'perfective', libelle: 'Perfective' },
  { cle: 'additive', libelle: 'Additive' },
];
export const INTERVENTIONS_LOGICIEL: ElementClassement<TypeLogiciel>[] = [
  { id: 'tva', texte: 'Corriger un calcul de TVA faux signalé par un client', attendu: 'corrective', pourquoi: 'Le défaut est constaté en exploitation.' },
  { id: '2038', texte: 'Corriger un horodatage qui débordera en 2038', attendu: 'preventive', pourquoi: 'Le défaut est déjà là, mais ne s’est pas encore manifesté.' },
  { id: 'facture', texte: 'Produire des factures électroniques, devenues obligatoires', attendu: 'adaptative', pourquoi: 'L’environnement légal a changé.' },
  { id: 'export', texte: 'Ajouter un export vers un tableur', attendu: 'additive', pourquoi: 'Une fonction en plus, que rien n’imposait.' },
  { id: 'api', texte: 'Remplacer un service de cartes supprimé par son éditeur', attendu: 'adaptative', pourquoi: 'L’environnement technique a changé.' },
  { id: 'refactor', texte: 'Réécrire un module illisible, à fonction égale', attendu: 'perfective', pourquoi: 'On améliore la facilité de maintenance.' },
];

// Arbre de décision de la section 2.5
export interface Reponses {
  panne?: boolean;
  /** true : rétablir vite ; false : supprimer la cause. */
  provisoire?: boolean;
  raison?: 'risque' | 'environnement' | 'ameliorer';
}
export function classer(r: Reponses): { type: string; detail: string } | null {
  if (r.panne === undefined) return null;
  if (r.panne) {
    if (r.provisoire === undefined) return null;
    return r.provisoire
      ? { type: 'Corrective : dépannage', detail: 'Action palliative. Enregistrez aussi la cause à supprimer (un « problème »), sinon le provisoire durera.' }
      : { type: 'Corrective : réparation', detail: 'Action curative, d’urgence ou différée. Elle passe par la gestion des changements.' };
  }
  switch (r.raison) {
    case 'risque': return { type: 'Préventive', detail: 'Systématique, conditionnelle ou prévisionnelle, selon ce qui la déclenche.' };
    case 'environnement': return { type: 'Adaptative', detail: 'Souvent sans urgence, mais avec une échéance fixe.' };
    case 'ameliorer': return { type: 'Perfective, additive ou amélioration', detail: 'Pour un logiciel, perfective si on améliore l’existant, additive si on ajoute une fonction ; amélioration pour un bien. Si sa fonction change, c’est une modification.' };
    default: return null;
  }
}

// Répartition du temps (section 2.6)
export type Poste = 'nonPlanifie' | 'reparation' | 'preventif' | 'adaptatif' | 'perfectif';
export const POSTES: { cle: Poste; libelle: string }[] = [
  { cle: 'nonPlanifie', libelle: 'Corrective, non planifiée' },
  { cle: 'reparation', libelle: 'Corrective, planifiée' },
  { cle: 'preventif', libelle: 'Préventive' },
  { cle: 'adaptatif', libelle: 'Adaptative' },
  { cle: 'perfectif', libelle: 'Perfective, additive, amélioration' },
];
export const MOIS_EQUIPE: Record<Poste, number> = { nonPlanifie: 168, reparation: 42, preventif: 63, adaptatif: 63, perfectif: 84 };
export function repartition(h: Record<Poste, number>) {
  const total = POSTES.reduce((s, p) => s + h[p.cle], 0);
  return { total, parts: POSTES.map((p) => ({ ...p, heures: h[p.cle], pct: total ? (100 * h[p.cle]) / total : 0 })) };
}

/** Exercice 2.7 : les huit interventions du livre. */
export type TypeExo = 'palliatif' | 'systematique' | 'conditionnelle' | 'latent' | 'differee' | 'adaptative' | 'perfective' | 'additive';
export const TYPES_EXO: { cle: TypeExo; libelle: string }[] = [
  { cle: 'palliatif', libelle: 'Corrective, palliative' },
  { cle: 'differee', libelle: 'Corrective différée' },
  { cle: 'systematique', libelle: 'Préventive systématique' },
  { cle: 'conditionnelle', libelle: 'Préventive conditionnelle' },
  { cle: 'latent', libelle: 'Préventive (défaut latent)' },
  { cle: 'adaptative', libelle: 'Adaptative' },
  { cle: 'perfective', libelle: 'Perfective' },
  { cle: 'additive', libelle: 'Additive' },
];
export const HUIT_INTERVENTIONS: ElementClassement<TypeExo>[] = [
  { id: '1', texte: 'Une fuite mémoire fait redémarrer le serveur au hasard. En attendant la correction, il est redémarré chaque nuit.', attendu: 'palliatif', pourquoi: 'Urgent à mettre en place, mais provisoire. La correction de la fuite sera la réparation curative.' },
  { id: '2', texte: 'Installation mensuelle des correctifs de sécurité des serveurs Windows.', attendu: 'systematique', pourquoi: 'À intervalles fixés. Urgent seulement si une faille est activement exploitée.' },
  { id: '3', texte: 'Un bouton affiche « Valider » au lieu de « Enregistrer », sans autre effet.', attendu: 'differee', pourquoi: 'C’est un défaut par rapport à la spécification, même sans conséquence. Il peut attendre.' },
  { id: '4', texte: 'Ajout d’un export vers un tableur.', attendu: 'additive', pourquoi: 'On dit souvent « évolutive ». C’est une demande de changement, pas un incident.' },
  { id: '5', texte: 'Un disque signale des secteurs réalloués en hausse ; il est remplacé.', attendu: 'conditionnelle', pourquoi: 'Possible seulement parce que l’état du disque est surveillé.' },
  { id: '6', texte: 'Le système des serveurs arrive en fin de support dans six mois ; migration vers la version suivante.', attendu: 'adaptative', acceptes: ['systematique'], pourquoi: 'Pas d’urgence, mais une échéance fixe. « Préventive » se défend aussi : on agit avant la panne ou la faille.' },
  { id: '7', texte: 'Remplacement d’un disque en panne dans une grappe RAID 6, le lendemain.', attendu: 'differee', pourquoi: 'La redondance permet d’attendre. En RAID 5, ce serait bien plus pressé.' },
  { id: '8', texte: 'Une revue de code découvre un compteur qui débordera dans dix-huit mois ; il est corrigé.', attendu: 'latent', acceptes: ['differee'], pourquoi: 'Préventive au sens de l’ISO/IEC/IEEE 14764 : le défaut existe, il ne s’est pas encore manifesté. « Corrective différée » se défend : on corrige bien un défaut, sans urgence.' },
];
