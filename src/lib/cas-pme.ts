// Calculs du chapitre 29 : le cas de la PME de commerce en ligne (Maison Lainière).
//
// Fonctions pures : elles servent aux composants interactifs des pages du chapitre et sont
// vérifiées par tests/cas-pme.test.ts (npm test). Toute valeur chiffrée citée dans les pages du
// chapitre doit pouvoir être recalculée ici ou dans les bibliothèques réutilisées (dispo.ts,
// sauvegarde.ts), plutôt que recopiée.
//
// Conventions :
// - les dates du plan sont des chaînes ISO « AAAA-MM-JJ », lues en UTC ;
// - les durées d'incident sont en minutes, les débits de requêtes en requêtes par seconde ;
// - les parts sont des fractions : 0,12 pour 12 %.

import {
  HEURES_ANNEE,
  disponibiliteParEvenements,
  indisponibiliteAutoriseeMinutes,
  mttr,
  noeudsNecessaires,
  politique,
  utilisationApresPerte,
  type Politique,
} from './dispo.ts';
import { perteMaxH } from './sauvegarde.ts';

// ---------------------------------------------------------------------------
// Le contexte (section 29.1)
// ---------------------------------------------------------------------------

export const CONTEXTE = {
  commandesParJour: 110,
  panierMoyen: 75,
  visitesParJour: 5500,
  chiffreAffaires: 3_000_000,
  effectif: 12,
} as const;

/** Chiffre d'affaires annuel déduit de l'activité courante (année de 365 jours). */
export function chiffreAffairesAnnuel(commandesParJour: number, panierMoyen: number, jours = 365): number {
  return commandesParJour * panierMoyen * jours;
}

/** Taux de conversion : commandes / visites. */
export function tauxConversion(commandes: number, visites: number): number {
  return visites > 0 ? commandes / visites : 0;
}

/** Chiffre d'affaires moyen d'une heure (8 760 h par an) : ordre de grandeur du coût d'une heure d'arrêt. */
export function chiffreAffairesHoraire(chiffreAffaires: number, heures = HEURES_ANNEE): number {
  return chiffreAffaires / heures;
}

// ---------------------------------------------------------------------------
// Le diagnostic et l'exercice de priorisation (sections 29.2 et 29.3)
// ---------------------------------------------------------------------------

export type NiveauRisque = 'faible' | 'moyen' | 'eleve';
export const LIBELLE_NIVEAU: Record<NiveauRisque, string> = { faible: 'faible', moyen: 'moyen', eleve: 'élevé' };

const POIDS: Record<NiveauRisque, number> = { faible: 1, moyen: 2, eleve: 3 };

/**
 * Grille de risque gravité × probabilité (chapitre 7 du livre) : produit des poids
 * (faible 1, moyen 2, élevé 3) ; 6 et plus = élevé, 3 et 4 = moyen, 1 et 2 = faible.
 */
export function niveauRisque(gravite: NiveauRisque, probabilite: NiveauRisque): NiveauRisque {
  const p = POIDS[gravite] * POIDS[probabilite];
  if (p >= 6) return 'eleve';
  if (p >= 3) return 'moyen';
  return 'faible';
}

/** Les quatre horizons proposés au lecteur, dans l'ordre chronologique. */
export type Horizon = 'h1' | 'h2' | 'h3' | 'h4';
export const HORIZONS: { cle: Horizon; libelle: string; debut: string; fin: string }[] = [
  { cle: 'h1', libelle: 'Tout de suite (16 février – 1er mars)', debut: '2026-02-16', fin: '2026-03-01' },
  { cle: 'h2', libelle: 'Au printemps (2 mars – 17 mai)', debut: '2026-03-02', fin: '2026-05-17' },
  { cle: 'h3', libelle: 'De mi-mai à l’été (18 mai – 13 septembre)', debut: '2026-05-18', fin: '2026-09-13' },
  { cle: 'h4', libelle: 'À l’automne, avant le pic (14 septembre – 27 novembre)', debut: '2026-09-14', fin: '2026-11-27' },
];

export function rangHorizon(h: Horizon): number {
  return Number(h.slice(1));
}

export interface Chantier {
  n: number;
  constat: string;
  gravite: NiveauRisque;
  probabilite: NiveauRisque;
  /** Risque écrit dans le tableau du livre. */
  risqueLivre: NiveauRisque;
  /** Horizon où le plan proposé fait commencer le chantier. */
  horizonPlan: Horizon;
  /** Début du chantier dans le diagramme de Gantt du plan. */
  debutPlan: string;
  /** Pourquoi le plan le place là. */
  justification: string;
}

export const CHANTIERS: Chantier[] = [
  {
    n: 1,
    constat: 'Sauvegarde écrite sur le serveur sauvegardé, aucune copie hors site fiable, jamais restaurée',
    gravite: 'eleve', probabilite: 'moyen', risqueLivre: 'eleve', horizonPlan: 'h2', debutPlan: '2026-03-02',
    justification: 'Le plus grave (perte irréparable des commandes), mais il demande un mois de travail : il démarre dès la fin des urgences, en mars. En attendant, une copie manuelle hors site de l’export est faite chaque jour.',
  },
  {
    n: 2,
    constat: 'Base unique, dans la même zone que tout le reste ; aucune procédure de reconstruction',
    gravite: 'eleve', probabilite: 'moyen', risqueLivre: 'eleve', horizonPlan: 'h2', debutPlan: '2026-04-06',
    justification: 'La réplique en zone B suppose une sauvegarde sûre et une montée de version préparée : avril, après la sauvegarde.',
  },
  {
    n: 3,
    constat: 'Aucune supervision des symptômes : seul un courriel du fournisseur si une machine ne répond plus au ping',
    gravite: 'eleve', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h2', debutPlan: '2026-04-01',
    justification: 'Indispensable avant l’été et le pic, mais il faut d’abord savoir quoi surveiller (sauvegardes, base) : avril, avec le prestataire.',
  },
  {
    n: 4,
    constat: 'Certificat TLS renouvelé à la main ; il expire dans 23 jours',
    gravite: 'eleve', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h1', debutPlan: '2026-02-16',
    justification: 'Échéance certaine et proche, correction d’une heure : tout de suite.',
  },
  {
    n: 5,
    constat: 'Ports PostgreSQL (5432) et exportateur de métriques (9100) ouverts sur Internet ; SSH par mot de passe',
    gravite: 'eleve', probabilite: 'moyen', risqueLivre: 'eleve', horizonPlan: 'h1', debutPlan: '2026-02-16',
    justification: 'Exploitable à tout moment, fermé en quelques heures : tout de suite, comme un changement préparé.',
  },
  {
    n: 6,
    constat: 'Correctifs du système en retard de quatre mois',
    gravite: 'eleve', probabilite: 'moyen', risqueLivre: 'eleve', horizonPlan: 'h1', debutPlan: '2026-02-16',
    justification: 'Des failles connues, donc exploitables, et un rattrapage de quelques jours : tout de suite.',
  },
  {
    n: 7,
    constat: 'Pas de plan pour le pic du Black Friday ; aucun test de charge',
    gravite: 'eleve', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h4', debutPlan: '2026-09-14',
    justification: 'Échéance connue mais lointaine (27 novembre) ; le test de charge suppose une supervision et une architecture stabilisées : septembre.',
  },
  {
    n: 8,
    constat: 'Journaux applicatifs avec adresses IP et courriels en clair, conservés sans limite ; disque à 78 %',
    gravite: 'moyen', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h3', debutPlan: '2026-05-18',
    justification: 'Le disque se surveille dès que la supervision existe ; la refonte des journaux va avec le chantier RGPD, en mai.',
  },
  {
    n: 9,
    constat: 'Aucune procédure d’incident ; la direction apprend les pannes par les réseaux sociaux',
    gravite: 'moyen', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h2', debutPlan: '2026-05-04',
    justification: 'Elle s’appuie sur les alertes : début mai, juste après la mise en place de la supervision.',
  },
  {
    n: 10,
    constat: 'Aucun registre des traitements ; contrat d’envoi de courriels sans clauses de sous-traitance ; durées de conservation non définies',
    gravite: 'moyen', probabilite: 'moyen', risqueLivre: 'moyen', horizonPlan: 'h3', debutPlan: '2026-05-18',
    justification: 'Risque moyen, sans échéance imminente : mai, avec les journaux.',
  },
  {
    n: 11,
    constat: 'Accessibilité jamais évaluée : panier inutilisable au clavier, captcha uniquement visuel',
    gravite: 'moyen', probabilite: 'eleve', risqueLivre: 'eleve', horizonPlan: 'h3', debutPlan: '2026-06-01',
    justification: 'Obligation en vigueur depuis juin 2025 et clients exclus aujourd’hui ; mais un audit puis quatre mois de corrections par le développeur : juin, après les chantiers qui menacent les données.',
  },
  {
    n: 12,
    constat: 'Une seule personne sait remettre le site en route ; rien n’est écrit',
    gravite: 'eleve', probabilite: 'moyen', risqueLivre: 'eleve', horizonPlan: 'h2', debutPlan: '2026-03-02',
    justification: 'Traité avec les données : la procédure de reconstruction s’écrit en même temps que la sauvegarde, et c’est le développeur qui exécute le test de reconstruction complète.',
  },
];

export interface CorrectionChantier {
  n: number;
  reponse: Horizon | '';
  ecart: number | null;
  /** 'identique', 'voisin' (un horizon d'écart), 'eloigne' (deux ou plus), 'vide'. */
  statut: 'identique' | 'voisin' | 'eloigne' | 'vide';
}

/** Compare les horizons choisis par le lecteur à ceux du plan. */
export function comparerAuPlan(
  reponses: Record<number, Horizon | ''>,
  chantiers: Chantier[] = CHANTIERS,
): { lignes: CorrectionChantier[]; identiques: number; voisins: number; eloignes: number } {
  const lignes = chantiers.map((c): CorrectionChantier => {
    const r = reponses[c.n] ?? '';
    if (!r) return { n: c.n, reponse: '', ecart: null, statut: 'vide' };
    const ecart = rangHorizon(r) - rangHorizon(c.horizonPlan);
    const statut = ecart === 0 ? 'identique' : Math.abs(ecart) === 1 ? 'voisin' : 'eloigne';
    return { n: c.n, reponse: r, ecart, statut };
  });
  return {
    lignes,
    identiques: lignes.filter((l) => l.statut === 'identique').length,
    voisins: lignes.filter((l) => l.statut === 'voisin').length,
    eloignes: lignes.filter((l) => l.statut === 'eloigne').length,
  };
}

// ---------------------------------------------------------------------------
// Dates du plan (section 29.3)
// ---------------------------------------------------------------------------

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function lireDate(iso: string): Date {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j));
}

/** Jour de la semaine d'une date ISO, en français. */
export function jourDeLaSemaine(iso: string): string {
  return JOURS[lireDate(iso).getUTCDay()];
}

/** Date ISO décalée de `jours` jours (fin d'une tâche de Gantt : début + durée). */
export function ajouterJours(iso: string, jours: number): string {
  const d = lireDate(iso);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Nombre de jours entre deux dates ISO. */
export function joursEntre(debut: string, fin: string): number {
  return Math.round((lireDate(fin).getTime() - lireDate(debut).getTime()) / 86_400_000);
}

/** Black Friday : le lendemain du quatrième jeudi de novembre. */
export function blackFriday(annee: number): string {
  const premier = new Date(Date.UTC(annee, 10, 1)).getUTCDay();
  const premierJeudi = 1 + ((4 - premier + 7) % 7);
  return `${annee}-11-${String(premierJeudi + 21 + 1).padStart(2, '0')}`;
}

/**
 * Jours de répit offerts par l'alerte d'expiration : le client ACME renouvelle à
 * `renouvellementJ` jours de l'échéance, l'alerte sonne à `alerteJ` jours.
 */
export function joursEchecAvantAlerte(renouvellementJ: number, alerteJ: number): number {
  return renouvellementJ - alerteJ;
}

// ---------------------------------------------------------------------------
// Perte de données : avant et après (section 29.3, phase 2)
// ---------------------------------------------------------------------------

/** Pire perte (h) avec un export quotidien de 15 min copié hors site en 15 min. */
export const RPO_EXPORT_SEUL_H = perteMaxH(24, 0.25, 0.25);
/** Pire perte (h) avec des journaux archivés au plus toutes les 5 min et copiés en 1 min environ. */
export const RPO_JOURNAUX_H = perteMaxH(5 / 60, 0, 1 / 60);

// ---------------------------------------------------------------------------
// Dimensionner le pic (section 29.3, phase 5)
// ---------------------------------------------------------------------------

export interface ParametresCharge {
  visitesParJour: number;
  requetesParVisite: number;
  /** Part du trafic quotidien concentrée dans l'heure la plus chargée (0,12 = 12 %). */
  partHeurePointe: number;
  /** Multiplicateur du jour de pic (8 = huit fois le trafic habituel). */
  multiplicateur: number;
}

export const CHARGE_LIVRE: ParametresCharge = {
  visitesParJour: 5500,
  requetesParVisite: 25,
  partHeurePointe: 0.12,
  multiplicateur: 8,
};

/** Requêtes dynamiques par jour. */
export function requetesParJour(p: ParametresCharge): number {
  return p.visitesParJour * p.requetesParVisite;
}

/** Débit (req/s) pendant l'heure de pointe d'un jour normal. */
export function debitPointeNormal(p: ParametresCharge): number {
  return (requetesParJour(p) * p.partHeurePointe) / 3600;
}

/** Débit (req/s) pendant l'heure de pointe du jour de pic. */
export function debitPointePic(p: ParametresCharge): number {
  return debitPointeNormal(p) * p.multiplicateur;
}

export interface LigneCapacite {
  pertes: number;
  restants: number;
  utilisation: number;
  verdict: 'tient' | 'tendu' | 'sature';
}

/** Utilisation des serveurs restants, avec 0 puis 1 serveur perdu, et serveurs nécessaires en N+1. */
export function bilanCapacite(
  charge: number,
  capaciteParServeur: number,
  serveurs: number,
  utilisationMax = 0.8,
): { lignes: LigneCapacite[]; necessairesNPlus1: number } {
  const lignes = [0, 1]
    .filter((p) => p < serveurs)
    .map((pertes) => {
      const u = utilisationApresPerte(serveurs, capaciteParServeur, charge, pertes);
      const verdict: LigneCapacite['verdict'] = u > 1 ? 'sature' : u > utilisationMax ? 'tendu' : 'tient';
      return { pertes, restants: serveurs - pertes, utilisation: u, verdict };
    });
  return { lignes, necessairesNPlus1: noeudsNecessaires(charge, capaciteParServeur, 1, utilisationMax) };
}

// ---------------------------------------------------------------------------
// Limitation de débit de nginx (limit_req), section 29.3, phase 5
// ---------------------------------------------------------------------------

export type IssueRequete = 'immediate' | 'differee' | 'rejetee';

export interface ResultatRequete {
  /** Instant d'arrivée, en millisecondes. */
  arrivee: number;
  issue: IssueRequete;
  /** Attente imposée par nginx avant de transmettre la requête, en millisecondes. */
  attente: number;
  /** Excédent mesuré à l'arrivée (en requêtes). */
  excedent: number;
}

/**
 * Algorithme du « seau qui fuit » de ngx_http_limit_req_module, pour une seule clé (une adresse) :
 * l'excédent diminue de `debit` requêtes par seconde et augmente de 1 par requête acceptée ; une
 * requête dont l'excédent dépasserait `burst` est rejetée (code 429 avec limit_req_status 429).
 * Sans nodelay, une requête acceptée attend excédent ÷ débit secondes ; avec nodelay, elle passe
 * tout de suite, mais l'excédent est compté de la même façon.
 */
export function simulerLimitReq(
  arrivees: number[],
  debit: number,
  burst: number,
  nodelay = false,
): ResultatRequete[] {
  if (debit <= 0) throw new RangeError('Le débit doit être positif.');
  const triees = [...arrivees].sort((a, b) => a - b);
  let excedent = 0;
  let derniere: number | null = null;
  return triees.map((t) => {
    if (derniere === null) {
      derniere = t;
      excedent = 0;
      return { arrivee: t, issue: 'immediate', attente: 0, excedent: 0 };
    }
    const e = Math.max(0, excedent - (debit * (t - derniere)) / 1000 + 1);
    if (e > burst + 1e-9) return { arrivee: t, issue: 'rejetee', attente: 0, excedent: e };
    excedent = e;
    derniere = t;
    const attente = nodelay ? 0 : (e / debit) * 1000;
    return { arrivee: t, issue: attente > 0 ? 'differee' : 'immediate', attente, excedent: e };
  });
}

/** Instants d'arrivée de `n` requêtes envoyées à `parSeconde` requêtes par seconde (0 = simultanées). */
export function rafale(n: number, parSeconde = 0, depart = 0): number[] {
  return Array.from({ length: n }, (_, i) => depart + (parSeconde > 0 ? (i * 1000) / parSeconde : 0));
}

/** Codes HTTP renvoyés dans l'ordre où les réponses arrivent (les rejets répondent tout de suite). */
export function codesDansLOrdre(resultats: ResultatRequete[]): number[] {
  return resultats
    .map((r) => ({ fin: r.arrivee + r.attente, code: r.issue === 'rejetee' ? 429 : 200 }))
    .sort((a, b) => a.fin - b.fin)
    .map((r) => r.code);
}

// ---------------------------------------------------------------------------
// Les résultats mesurés (section 29.4)
// ---------------------------------------------------------------------------

export interface MesuresBilan {
  incidentsAvant: number;
  minutesAvant: number;
  incidentsApres: number;
  minutesApres: number;
  requetes: number;
  echecs: number;
  /** Objectif du SLO (0,995 = 99,5 %). */
  objectif: number;
}

export const MESURES_LIVRE: MesuresBilan = {
  incidentsAvant: 5,
  minutesAvant: 9 * 60 + 40,
  incidentsApres: 4,
  minutesApres: 2 * 60 + 6,
  requetes: 45_000,
  echecs: 58,
  objectif: 0.995,
};

export interface Bilan {
  mttrAvantMin: number;
  mttrApresMin: number;
  sli: number;
  budgetEchecs: number;
  partConsommee: number;
  budgetRestantPct: number;
  politique: Politique;
  /** Panne totale autorisée sur un mois de 30 jours, en minutes. */
  panneMensuelleMin: number;
}

/** Recalcule les indicateurs du bilan avec les fonctions du chapitre 24 (dispo.ts). */
export function calculerBilan(m: MesuresBilan): Bilan {
  const mttrAvantMin = mttr(m.minutesAvant, m.incidentsAvant);
  const mttrApresMin = mttr(m.minutesApres, m.incidentsApres);
  const sli = disponibiliteParEvenements(m.requetes - m.echecs, m.requetes);
  const budgetEchecs = (1 - m.objectif) * m.requetes;
  const partConsommee = budgetEchecs > 0 ? m.echecs / budgetEchecs : Infinity;
  const budgetRestantPct = (1 - partConsommee) * 100;
  return {
    mttrAvantMin,
    mttrApresMin,
    sli,
    budgetEchecs,
    partConsommee,
    budgetRestantPct,
    politique: politique(budgetRestantPct),
    panneMensuelleMin: indisponibiliteAutoriseeMinutes(m.objectif, 30 * 24),
  };
}

// ---------------------------------------------------------------------------
// Accessibilité : microentreprise au sens de la directive (UE) 2019/882 (section 29.3, phase 4)
// ---------------------------------------------------------------------------

/**
 * Microentreprise (directive (UE) 2019/882, art. 3, point 23) : moins de 10 personnes ET
 * chiffre d'affaires annuel n'excédant pas 2 M€ OU total du bilan annuel n'excédant pas 2 M€.
 */
export function estMicroentreprise(effectif: number, chiffreAffaires: number, totalBilan: number): boolean {
  return effectif < 10 && (chiffreAffaires <= 2_000_000 || totalBilan <= 2_000_000);
}
