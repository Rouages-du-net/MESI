// Calculs et données du chapitre 30 : cas d'un éditeur SaaS dans la santé (partie VIII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/cas-sante.test.ts (npm test). Toute valeur chiffrée
// citée dans les pages doit pouvoir être recalculée ici ou dans les bibliothèques réutilisées
// (dispo.ts, sauvegarde.ts, alertes.ts, cycle-incident.ts).
//
// Conventions :
// - une disponibilité ou une part est un ratio entre 0 et 1 ;
// - les durées sont en minutes, sauf mention « H » (heures) dans le nom ;
// - l'entreprise, les personnes et les chiffres du cas sont fictifs.

import {
  budgetMinutes,
  disponibilite,
  disponibiliteParEvenements,
  indisponibiliteAutoriseeMinutes,
  minutesConsommees,
  politique,
  type Politique,
} from './dispo.ts';
import { debitReseauMoS, etapesReprise, perteMaxH, totalH, type EtapeReprise } from './sauvegarde.ts';
import { incrementsScenario, simulerBudget, type RegleBudget } from './alertes.ts';
import { priseEnChargeAvecEscalade, semainesAstreinteParAn } from './cycle-incident.ts';

// ---------------------------------------------------------------------------
// Correction générique d'un exercice « un choix par élément »
// ---------------------------------------------------------------------------

export interface ElementACorriger<T extends string> {
  id: string;
  /** Réponse du plan proposé. */
  attendu: T;
  /** Autres réponses défendables, acceptées comme justes (le commentaire dit pourquoi). */
  acceptes?: T[];
}

export interface Correction<T extends string> {
  details: { id: string; reponse: T | ''; juste: boolean; attendu: T }[];
  justes: number;
  repondues: number;
  total: number;
}

export function corrigerChoix<T extends string>(
  elements: ElementACorriger<T>[],
  reponses: Record<string, T | ''>,
): Correction<T> {
  const details = elements.map((e) => {
    const reponse = reponses[e.id] ?? '';
    const juste = reponse !== '' && (reponse === e.attendu || (e.acceptes ?? []).includes(reponse));
    return { id: e.id, reponse, juste, attendu: e.attendu };
  });
  return {
    details,
    justes: details.filter((d) => d.juste).length,
    repondues: details.filter((d) => d.reponse !== '').length,
    total: elements.length,
  };
}

// ---------------------------------------------------------------------------
// 30.2 Diagnostic et priorités
// ---------------------------------------------------------------------------

export type Horizon = 'immediat' | 'avant-audit' | 'apres-audit';

export const HORIZONS: { cle: Horizon; libelle: string }[] = [
  { cle: 'immediat', libelle: 'Tout de suite (dans la journée)' },
  { cle: 'avant-audit', libelle: 'Avant l’audit HDS (avril 2026)' },
  { cle: 'apres-audit', libelle: 'Après l’audit (d’ici fin 2026)' },
];

export interface Constat extends ElementACorriger<Horizon> {
  numero: number;
  titre: string;
  pourquoi: string;
}

/** Les neuf constats du diagnostic de septembre 2025, avec l'horizon retenu par le plan. */
export const CONSTATS: Constat[] = [
  {
    id: 'c1',
    numero: 1,
    titre: 'Des traces d’erreur contenant des noms de patients partent vers un outil hébergé hors de l’EEE.',
    attendu: 'immediat',
    pourquoi:
      'Chaque heure de plus envoie de nouvelles données de santé hors de l’EEE : on coupe le flux le jour même et on informe les établissements clients. Le remplacement de l’outil, lui, se fait avant l’audit.',
  },
  {
    id: 'c2',
    numero: 2,
    titre: 'Pas de mode dégradé : sans le logiciel, les soignants n’ont plus les plans de soins.',
    attendu: 'avant-audit',
    acceptes: ['immediat'],
    pourquoi:
      'C’est la mesure qui protège le plus directement les patients : on la lance tout de suite, mais elle demande des semaines (postes de secours dans 150 établissements, procédure écrite avec les soignants, premier exercice). Elle doit être prête avant l’audit, qui examine la continuité.',
  },
  {
    id: 'c3',
    numero: 3,
    titre: 'Sauvegardes dans la même région, sans copie immuable ni restauration chronométrée.',
    attendu: 'avant-audit',
    pourquoi:
      'Un rançongiciel détruirait les instantanés, et le RPO contractuel n’est pas tenu pour les pièces jointes. L’audit examine la politique de sauvegarde et les preuves de restauration : il faut un premier test complet avant avril.',
  },
  {
    id: 'c4',
    numero: 4,
    titre: '« Garde » informelle : deux ingénieurs joignables en permanence, réaction attendue en 5 minutes.',
    attendu: 'avant-audit',
    acceptes: ['immediat'],
    pourquoi:
      'Risque juridique et humain immédiat : on peut cesser dès maintenant d’exiger 5 minutes. Mais une astreinte organisée (rotation, contreparties) passe par un accord ou par l’avis du CSE : quelques semaines (accord signé en janvier 2026).',
  },
  {
    id: 'c5',
    numero: 5,
    titre: 'Une priorité « P1-médical » hors matrice, que personne ne sait déclencher.',
    attendu: 'avant-audit',
    pourquoi:
      'Peu coûteux à corriger (préciser les critères d’impact), et la gestion des incidents fait partie de l’audit.',
  },
  {
    id: 'c6',
    numero: 6,
    titre: 'Journaux d’accès aux dossiers modifiables par un administrateur, et jamais lus.',
    attendu: 'avant-audit',
    pourquoi:
      'La collecte et la conservation des traces d’accès font partie de l’activité 5 que l’éditeur fait certifier : l’auditeur les examinera.',
  },
  {
    id: 'c7',
    numero: 7,
    titre: 'Engagement de 99,9 % par mois, sans aucune mesure ; plaintes de lenteur à 7 h.',
    attendu: 'apres-audit',
    acceptes: ['avant-audit'],
    pourquoi:
      'Ni risque immédiat pour les patients, ni condition de la certification : on construit les SLI et les SLO une fois les urgences traitées (résultats mesurés à partir de juin 2026). Commencer plus tôt reste défendable : la règle d’alerte sur le budget d’erreur s’installe avec celles du mode dégradé.',
  },
  {
    id: 'c8',
    numero: 8,
    titre: 'Bibliothèques de l’application mobile non inventoriées ; aucune procédure de signalement des vulnérabilités.',
    attendu: 'apres-audit',
    pourquoi:
      'Échéance fixée par le Cyber Resilience Act : les obligations de signalement s’appliquent à partir du 11 septembre 2026. À traiter après l’audit, mais avant cette date.',
  },
  {
    id: 'c9',
    numero: 9,
    titre: 'Les clients publics exigent le RGAA ; aucune évaluation n’a été faite.',
    attendu: 'apres-audit',
    pourquoi:
      'Enjeu commercial et d’inclusion réel, mais sans risque immédiat pour les patients ni lien avec la certification : évaluation et plan d’amélioration en 2026.',
  },
];

// ---------------------------------------------------------------------------
// 30.3 Mode dégradé : règles d'alerte (vérifiées avec promtool 2.45)
// ---------------------------------------------------------------------------

/**
 * Minute à laquelle l'alerte de copie périmée se déclenche, Prometheus évaluant la règle chaque
 * minute : la condition `time() − horodatage > seuil` est stricte, donc vraie pour la première
 * fois une minute après le seuil, puis la clause `for` s'ajoute.
 */
export function declenchementCopieMin(derniereCopieMin: number, seuilMin = 120, pourMin = 10): number {
  return derniereCopieMin + seuilMin + 1 + pourMin;
}

/** Alerte de consommation rapide du plan de soins : SLO de 99,9 %, seuil 14,4 × 0,1 % = 1,44 %. */
export const REGLE_PLAN_DE_SOINS: RegleBudget = { objectif: 0.999, facteur: 14.4, longue: 60, courte: 5, pour: 2 };

/**
 * Minutes d'erreurs avant que l'alerte passe en attente (pending) puis se déclenche (firing),
 * pour un taux d'erreur constant `part`, après deux heures sans erreur. Même convention de
 * fenêtre que promtool (vérifiée sur le fichier de test du chapitre).
 */
export function delaisAlertePlan(part: number, r: RegleBudget = REGLE_PLAN_DE_SOINS): { pending: number; firing: number } {
  const debut = 121;
  const { total, erreurs } = incrementsScenario({ debit: 1000, debut, duree: 120, part, horizon: 260 });
  const { etats } = simulerBudget(erreurs, total, r);
  const p = etats.indexOf('pending');
  const f = etats.indexOf('firing');
  return { pending: p < 0 ? Infinity : p - debut + 1, firing: f < 0 ? Infinity : f - debut + 1 };
}

/** Part du budget d'une fenêtre de `jours` jours consommée en une heure à un taux de consommation donné. */
export function partBudgetParHeure(tauxConsommation: number, jours: number): number {
  return tauxConsommation / (jours * 24);
}

// ---------------------------------------------------------------------------
// 30.3 Sauvegardes et reprise
// ---------------------------------------------------------------------------

export interface ObjectifReprise {
  donnees: string;
  rpoMin: number;
  rtoH: number;
}

export const OBJECTIFS_REPRISE: ObjectifReprise[] = [
  { donnees: 'Base (plans de soins, soins réalisés)', rpoMin: 5, rtoH: 4 },
  { donnees: 'Pièces jointes', rpoMin: 60, rtoH: 24 },
  { donnees: 'Journaux d’accès', rpoMin: 5, rtoH: 72 },
];

/** Estimation du livre (rto.py du chapitre 10) : restauration de la base de 400 Go à 2,5 Gbit/s. */
export function estimationRtoBase(rechargementH = 0): { etapes: EtapeReprise[]; totalH: number } {
  const etapes = etapesReprise({
    detectionH: 0.25,
    decisionH: 0.5,
    preparationH: 0.75,
    volumeGo: 400,
    debitMoS: debitReseauMoS(2.5),
    rechargementH,
    verificationH: 1.5,
  });
  return { etapes, totalH: totalH(etapes) };
}

/**
 * Perte au pire pour les pièces jointes (en minutes) : la sauvegarde restic écrit directement
 * dans le dépôt de la seconde région, il n'y a donc pas de délai de copie supplémentaire.
 */
export function pertePiecesJointesMin(intervalleMin: number, dureeSauvegardeMin: number): number {
  return perteMaxH(intervalleMin / 60, dureeSauvegardeMin / 60, 0) * 60;
}

// ---------------------------------------------------------------------------
// 30.3 Astreinte
// ---------------------------------------------------------------------------

export interface ParametresAstreinte {
  /** Personnes dans la rotation. */
  personnes: number;
  /** 1 : un primaire par semaine ; 2 : un primaire et un secondaire, pris dans la même rotation. */
  rolesParSemaine: 1 | 2;
  /** Appels nocturnes par semaine d'astreinte (primaire). */
  appelsNuitParSemaine: number;
  /** Durée moyenne d'une intervention de nuit, en minutes. */
  dureeInterventionMin: number;
  /** Délai d'accusé de réception demandé, en minutes. */
  delaiAccuseMin: number;
  /** Délai après lequel l'alerte non acquittée passe au secondaire, en minutes. */
  delaiEscaladeMin: number;
  /** Délai d'intervention promis, en minutes. */
  delaiInterventionMin: number;
  /** Heure de fin d'une intervention de nuit, en minutes depuis minuit (3 h 30 = 210). */
  finInterventionMin: number;
  /** Repos à garantir après l'intervention, en minutes (11 h, règle de l'accord du cas). */
  reposMin?: number;
}

export interface BilanAstreinte {
  semainesParAn: number;
  semainesPrimaireParAn: number;
  appelsNuitParPersonneAn: number;
  heuresInterventionParPersonneAn: number;
  /** Prise en charge au pire : le primaire ne répond pas, le secondaire utilise tout son délai. */
  priseEnChargeAuPireMin: number;
  /** La prise en charge au pire laisse-t-elle le délai d'intervention promis ? */
  delaiTenuAuPire: boolean;
  /** Heure de reprise au plus tôt le lendemain, en minutes depuis minuit. */
  repriseMin: number;
  objectifAppelsTenu: boolean;
  /** Délai d'intervention de moins de 15 min : contrainte forte (repère du cas, pas un seuil légal). */
  delaiTresCourt: boolean;
}

export const ASTREINTE_SOINS: ParametresAstreinte = {
  personnes: 6,
  rolesParSemaine: 2,
  appelsNuitParSemaine: 0.8,
  dureeInterventionMin: 50,
  delaiAccuseMin: 15,
  delaiEscaladeMin: 15,
  delaiInterventionMin: 30,
  finInterventionMin: 3 * 60 + 30,
};

/** Objectif du cas : moins de deux appels nocturnes par semaine d'astreinte. */
export const OBJECTIF_APPELS_NUIT = 2;

export function bilanAstreinte(p: ParametresAstreinte): BilanAstreinte {
  if (p.personnes < 1) throw new RangeError('Il faut au moins une personne.');
  const semainesPrimaire = semainesAstreinteParAn(p.personnes);
  const appels = p.appelsNuitParSemaine * semainesPrimaire;
  const auPire =
    p.rolesParSemaine === 2 ? priseEnChargeAvecEscalade(p.delaiEscaladeMin, 1, p.delaiAccuseMin) : Infinity;
  return {
    semainesParAn: semainesPrimaire * p.rolesParSemaine,
    semainesPrimaireParAn: semainesPrimaire,
    appelsNuitParPersonneAn: appels,
    heuresInterventionParPersonneAn: (appels * p.dureeInterventionMin) / 60,
    priseEnChargeAuPireMin: auPire,
    delaiTenuAuPire: auPire < p.delaiInterventionMin,
    repriseMin: (p.finInterventionMin + (p.reposMin ?? 11 * 60)) % 1440,
    objectifAppelsTenu: p.appelsNuitParSemaine < OBJECTIF_APPELS_NUIT,
    delaiTresCourt: p.delaiInterventionMin < 15,
  };
}

/** 210 → « 3 h 30 » ; 870 → « 14 h 30 » ; 600 → « 10 h ». */
export function formatHeureDuJour(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${h} h ${String(mm).padStart(2, '0')}` : `${h} h`;
}

/** « 3 h 30 », « 3:30 », « 3h », « 14 » → minutes depuis minuit ; NaN si illisible. */
export function lireHeureDuJour(saisie: string): number {
  const m = /^\s*(\d{1,2})\s*(?:[h:]\s*(\d{1,2})?)?\s*$/i.exec(saisie);
  if (!m) return NaN;
  const h = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  if (h > 23 || mm > 59) return NaN;
  return h * 60 + mm;
}

// ---------------------------------------------------------------------------
// 30.3 Périmètre HDS : plateforme, éditeur ou autre obligation
// ---------------------------------------------------------------------------

export type Perimetre = 'plateforme' | 'editeur' | 'hors-hds';

export const PERIMETRES: { cle: Perimetre; libelle: string }[] = [
  { cle: 'plateforme', libelle: 'Plateforme d’hébergement (activités 1 à 4, 6)' },
  { cle: 'editeur', libelle: 'Soins Connect, au titre de l’activité 5' },
  { cle: 'hors-hds', libelle: 'Hors certification HDS (autre obligation)' },
];

export interface TacheHds extends ElementACorriger<Perimetre> {
  texte: string;
  pourquoi: string;
  /** Point d'interprétation à confirmer avec l'organisme certificateur. */
  aConfirmer?: boolean;
}

export const TACHES_HDS: TacheHds[] = [
  {
    id: 'h1',
    texte: 'Maintenir l’alimentation électrique, la climatisation et le contrôle d’accès des centres de données.',
    attendu: 'plateforme',
    pourquoi: 'Activité 1 : mise à disposition et maintien en condition opérationnelle des sites physiques.',
  },
  {
    id: 'h2',
    texte: 'Remplacer le disque défaillant d’un serveur physique.',
    attendu: 'plateforme',
    pourquoi: 'Activité 2 : infrastructure matérielle. Soins Connect ne voit que des machines virtuelles.',
  },
  {
    id: 'h3',
    texte: 'Fournir les machines virtuelles, le stockage objet et le service de gestion des clés.',
    attendu: 'plateforme',
    pourquoi: 'Activités 3 et 4 : infrastructure virtuelle et plateforme d’hébergement d’applications.',
  },
  {
    id: 'h4',
    texte: 'Attribuer, puis revoir chaque année, les droits nominatifs des administrateurs sur les bases de production.',
    attendu: 'editeur',
    pourquoi:
      'C’est l’une des quatre sous-activités qui définissent l’activité 5 dans le référentiel : attribution et revue annuelle de droits nominatifs, justifiés et nécessaires.',
  },
  {
    id: 'h5',
    texte: 'Conserver la trace de chaque accès d’un administrateur aux données de production, avec son motif (ticket).',
    attendu: 'editeur',
    pourquoi: 'Activité 5 : collecte et conservation des traces des accès effectués et de leurs motifs.',
  },
  {
    id: 'h6',
    texte: 'Valider le plan d’intervention avant une migration de schéma en production.',
    attendu: 'editeur',
    pourquoi: 'Activité 5 : validation préalable des interventions, pour s’assurer qu’elles ne dégradent pas la sécurité.',
  },
  {
    id: 'h7',
    texte: 'Lancer et surveiller la sauvegarde restic des pièces jointes vers le stockage objet de la seconde région.',
    attendu: 'editeur',
    aConfirmer: true,
    pourquoi:
      'Le référentiel limite l’activité 6 aux sauvegardes externalisées ; les sauvegardes intrinsèquement nécessaires aux activités 1 à 5 relèvent de ces activités. Ici, Soins Connect sauvegarde le système qu’il exploite : activité 5. Le périmètre exact se confirme avec l’organisme certificateur.',
  },
  {
    id: 'h8',
    texte: 'Proposer, en tant que service vendu, la sauvegarde externalisée des données d’autres clients.',
    attendu: 'plateforme',
    pourquoi: 'Activité 6 : sauvegarde des données de santé, pour laquelle la plateforme est certifiée.',
  },
  {
    id: 'h9',
    texte: 'Informer les établissements clients d’une violation de données dans les meilleurs délais.',
    attendu: 'hors-hds',
    pourquoi: 'Obligation du sous-traitant au titre du RGPD (article 33, paragraphe 2), indépendante de la certification.',
  },
  {
    id: 'h10',
    texte: 'Signaler une vulnérabilité activement exploitée de l’application mobile.',
    attendu: 'hors-hds',
    pourquoi: 'Obligation du fabricant au titre du Cyber Resilience Act (article 14), applicable depuis le 11 septembre 2026.',
  },
  {
    id: 'h11',
    texte: 'Développer une nouvelle fonction du plan de soins.',
    attendu: 'hors-hds',
    pourquoi:
      'Éditer un logiciel n’est pas une activité d’hébergement. Le déploiement de la nouvelle version en production, lui, est une intervention de l’activité 5.',
  },
  {
    id: 'h12',
    texte: 'Rendre l’interface web conforme au RGAA pour les clients publics.',
    attendu: 'hors-hds',
    pourquoi: 'Obligation d’accessibilité des clients publics, qui la reportent dans leurs marchés.',
  },
];

// ---------------------------------------------------------------------------
// 30.3 Mesurer le service et 30.4 Résultats
// ---------------------------------------------------------------------------

export const SLO_PLAN = 0.999;
export const FENETRE_SLO_JOURS = 28;

export interface BilanSli {
  sli: number;
  echecsAutorises: number;
  partConsommee: number;
  restantPct: number;
  politique: Politique;
}

/** SLI par événements et budget d'erreur d'une fenêtre (chapitre 24). */
export function bilanSli(echecs: number, total: number, objectif = SLO_PLAN): BilanSli {
  const sli = disponibiliteParEvenements(total - echecs, total);
  const echecsAutorises = (1 - objectif) * total;
  const partConsommee = echecs / echecsAutorises;
  const restantPct = (1 - partConsommee) * 100;
  return { sli, echecsAutorises, partConsommee, restantPct, politique: politique(restantPct) };
}

/** Disponibilité d'un mois de `jours` jours après `indispoMin` minutes d'indisponibilité totale. */
export function dispoMois(indispoMin: number, jours: number): number {
  const total = jours * 24;
  return disponibilite(total - indispoMin / 60, total);
}

/** Question 6 : part du budget de 28 jours consommée par un incident partiel. */
export function partBudgetIncident(dureeMin: number, impact: number, objectif = SLO_PLAN, jours = FENETRE_SLO_JOURS): number {
  return minutesConsommees([{ jour: 1, dureeMinutes: dureeMin, impact }]) / budgetMinutes(objectif, jours);
}

export interface Affirmation {
  id: string;
  texte: string;
  exacte: boolean;
  calcul: string;
}

/** Affirmations à vérifier (page des résultats) ; chaque calcul est recalculé dans le test. */
export const AFFIRMATIONS: Affirmation[] = [
  {
    id: 'a1',
    texte: 'Le SLI du plan de soins sur 28 jours est de 99,97 % : 2 940 échecs sur 9 800 000 consultations.',
    exacte: true,
    calcul: '1 − 2 940 ÷ 9 800 000 = 0,9997, soit 99,97 %.',
  },
  {
    id: 'a2',
    texte: 'Ces 2 940 échecs consomment 30 % du budget d’erreur.',
    exacte: true,
    calcul: 'Budget : 0,1 % × 9 800 000 = 9 800 échecs autorisés ; 2 940 ÷ 9 800 = 30 %. Politique : déploiements libres.',
  },
  {
    id: 'a3',
    texte: 'Sur un mois de 31 jours, le SLA de 99,9 % autorise 43,2 minutes d’indisponibilité.',
    exacte: false,
    calcul: '0,1 % × 31 × 24 × 60 = 44,6 minutes. 43,2 minutes, c’est le budget d’un mois de 30 jours.',
  },
  {
    id: 'a4',
    texte: 'La panne nocturne de 2 h 10 de mars 2025 a ramené la disponibilité du mois à 99,71 %.',
    exacte: true,
    calcul: '1 − 130 ÷ 44 640 = 0,99709, soit 99,71 % : le SLA de 99,9 % n’était pas tenu.',
  },
  {
    id: 'a5',
    texte: 'La restauration complète de septembre (3 h 05) tient le RTO de 4 heures de la base.',
    exacte: true,
    calcul: '3 h 05 < 4 h : 55 minutes de marge, contre 20 minutes en mars (3 h 40).',
  },
  {
    id: 'a6',
    texte: 'L’exercice de bascule régionale (40 secondes de données perdues, service rétabli en 2 h 10) tient le RPO et le RTO de la base.',
    exacte: true,
    calcul: '40 s < 5 min et 2 h 10 < 4 h. L’exercice ne mesure qu’un scénario : la corruption logique se mesure par la restauration complète.',
  },
  {
    id: 'a7',
    texte: 'Avec une sauvegarde restic toutes les heures, le RPO d’une heure des pièces jointes est tenu.',
    exacte: false,
    calcul:
      'Perte au pire = intervalle + durée de la sauvegarde (chapitre 10) : avec 10 minutes de sauvegarde, 1 h 10. Une sauvegarde toutes les 30 minutes ramène la perte au pire à 40 minutes.',
  },
  {
    id: 'a8',
    texte: 'Un poste de secours qui ne copie plus déclenche l’alerte CopieDegradeePerimee 2 h 10 après sa dernière copie.',
    exacte: false,
    calcul:
      'La condition « plus de 2 h » est stricte : évaluée chaque minute, elle devient vraie à 2 h 01, et l’alerte se déclenche après les 10 minutes du for, à 2 h 11. promtool le confirme.',
  },
  {
    id: 'a9',
    texte: 'Avec 6 personnes, un primaire et un secondaire chaque semaine, chacun tient environ 9 semaines d’astreinte par an.',
    exacte: false,
    calcul:
      '52 ÷ 6 ≈ 8,7 semaines comme primaire, autant comme secondaire : environ 17 semaines d’astreinte par an, toutes à compenser.',
  },
  {
    id: 'a10',
    texte: 'Avec 0,8 appel nocturne par semaine d’astreinte, l’objectif de moins de deux appels est tenu.',
    exacte: true,
    calcul: '0,8 < 2 ; soit environ 7 nuits interrompues par an pour chaque primaire (0,8 × 8,7).',
  },
  {
    id: 'a11',
    texte: 'L’alerte au taux de consommation 14,4 signale exactement 2 % du budget de 28 jours consommés en une heure.',
    exacte: false,
    calcul:
      '14,4 h ÷ (28 × 24 h) ≈ 2,14 %. Le facteur 14,4 a été calculé pour une fenêtre de 30 jours (14,4 ÷ 720 = 2 %) ; sur 28 jours, l’alerte reste valable, mais le libellé doit dire « plus de 2 % ».',
  },
  {
    id: 'a12',
    texte: 'Le SLI de fraîcheur des postes de secours (99,6 %) tient son objectif de 99 %.',
    exacte: true,
    calcul: '99,6 % ≥ 99 % : moins d’une mesure sur cent trouve un poste en retard, contre une sur cent autorisée.',
  },
];

/** Corrige les réponses « exacte » / « fausse » de l'exercice de vérification. */
export function corrigerAffirmations(reponses: Record<string, 'exacte' | 'fausse' | ''>): Correction<'exacte' | 'fausse'> {
  return corrigerChoix(
    AFFIRMATIONS.map((a) => ({ id: a.id, attendu: a.exacte ? ('exacte' as const) : ('fausse' as const) })),
    reponses,
  );
}

/** Indisponibilité autorisée par le SLA de 99,9 % sur un mois de `jours` jours, en minutes. */
export function budgetSlaMoisMin(jours: number, objectif = SLO_PLAN): number {
  return indisponibiliteAutoriseeMinutes(objectif, jours * 24);
}
