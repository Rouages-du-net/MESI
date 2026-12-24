// Règles et calculs du chapitre 28 : traçabilité et audit (partie VII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/tracabilite.test.ts (npm test).

import type { ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 28.1 Que mettre dans une piste d'audit ?
// ---------------------------------------------------------------------------

export type SortTrace = 'tracer' | 'exclure';
export const SORTS_TRACE: { cle: SortTrace; libelle: string }[] = [
  { cle: 'tracer', libelle: 'À tracer' },
  { cle: 'exclure', libelle: 'À ne jamais écrire' },
];
export const ELEMENTS_TRACE: ElementClassement<SortTrace>[] = [
  { id: 'droits', texte: 'L’ajout d’un compte au groupe des administrateurs', attendu: 'tracer', pourquoi: 'Un changement de droits explique souvent la suite.' },
  { id: 'mdp', texte: 'Le mot de passe erroné saisi lors d’un échec de connexion', attendu: 'exclure', pourquoi: 'C’est souvent le vrai mot de passe, à une faute de frappe près. On trace l’échec, pas la saisie.' },
  { id: 'purge', texte: 'L’arrêt du service de journalisation', attendu: 'tracer', pourquoi: 'Celui qui veut effacer ses traces commence par là.' },
  { id: 'export', texte: 'L’export de 4 000 fiches clients par un utilisateur', attendu: 'tracer', pourquoi: 'On note qui, quand, combien de fiches et pour quel motif.' },
  { id: 'contenu', texte: 'Le contenu du dossier médical consulté', attendu: 'exclure', pourquoi: 'L’identifiant du dossier suffit. Sinon le journal devient une copie des données sensibles.' },
  { id: 'refus', texte: 'Un accès refusé faute de droits', attendu: 'tracer', pourquoi: 'Les refus répétés signalent une erreur de droits, ou une tentative.' },
  { id: 'jeton', texte: 'Le jeton de session de l’utilisateur', attendu: 'exclure', pourquoi: 'Qui lit le journal pourrait se faire passer pour lui.' },
];

// ---------------------------------------------------------------------------
// 28.3 Propriétés d'une trace probante
// ---------------------------------------------------------------------------

export type Propriete = 'exhaustivite' | 'heure' | 'integrite' | 'imputabilite' | 'conservation';
export const PROPRIETES: { cle: Propriete; libelle: string }[] = [
  { cle: 'exhaustivite', libelle: 'Rien ne manque' },
  { cle: 'heure', libelle: 'L’heure est juste' },
  { cle: 'integrite', libelle: 'Rien n’a été modifié' },
  { cle: 'imputabilite', libelle: 'On sait qui a agi' },
  { cle: 'conservation', libelle: 'Gardée ni trop, ni trop peu' },
];
export const DEFAUTS_TRACE: ElementClassement<Propriete>[] = [
  { id: 'partage', texte: 'Cinq personnes utilisent le même compte « admin »', attendu: 'imputabilite', pourquoi: 'Le journal dira « admin a supprimé la base », et rien de plus.' },
  { id: 'muet', texte: 'Un serveur n’envoie plus ses journaux depuis trois semaines, sans alerte', attendu: 'exhaustivite', pourquoi: 'Le silence d’une source doit déclencher une alerte.' },
  { id: 'ntp', texte: 'Le pare-feu a deux minutes de retard sur les serveurs', attendu: 'heure', pourquoi: 'L’ordre des événements devient faux.' },
  { id: 'local', texte: 'Les journaux restent sur la machine, où root peut les réécrire', attendu: 'integrite', pourquoi: 'La personne tracée ne doit pas pouvoir modifier ses traces.' },
  { id: 'purge', texte: 'Les journaux sont effacés après sept jours ; l’incident est découvert au bout d’un mois', attendu: 'conservation', pourquoi: 'La durée doit être définie et justifiée.' },
];

// ---------------------------------------------------------------------------
// 28.3 Remettre à l'heure des journaux de machines décalées
// ---------------------------------------------------------------------------

export interface EvenementDate {
  machine: string;
  /** Heure écrite dans le journal, en secondes depuis minuit. */
  affichee: number;
  /** Avance de l'horloge de la machine, en secondes (négative si elle retarde). */
  avance: number;
  texte: string;
}
const hms = (h: number, m: number, s: number) => h * 3600 + m * 60 + s;
export const heure = (t: number) => [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((n) => String(n).padStart(2, '0')).join(':');

export const JOURNAUX_DECALES: EvenementDate[] = [
  { machine: 'bastion', affichee: hms(14, 2, 25), avance: 0, texte: 'ouverture de session, amartin' },
  { machine: 'srv-web-01', affichee: hms(14, 3, 20), avance: -75, texte: 'redémarrage du service web' },
  { machine: 'application', affichee: hms(14, 4, 5), avance: 0, texte: 'première erreur : table introuvable' },
  { machine: 'srv-bdd-01', affichee: hms(14, 5, 40), avance: 110, texte: 'suppression de la table' },
];

/** Événements triés, avec ou sans correction de l'avance de chaque horloge. */
export function chronologie(evts: EvenementDate[], corriger: boolean): (EvenementDate & { t: number })[] {
  return evts.map((e) => ({ ...e, t: corriger ? e.affichee - e.avance : e.affichee })).sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------------------
// 28.3 Chaînage de hachés (même calcul que chaine.py)
// ---------------------------------------------------------------------------

export const GRAINE = 'journal-srv-web-01';
export const JOURNAL_ADMIN = [
  '2026-11-14T09:02:11+01:00 bastion session=8812 utilisateur=amartin cible=srv-web-01 action=ouverture',
  '2026-11-14T09:03:40+01:00 srv-web-01 sudo utilisateur=amartin commande="systemctl restart nginx" resultat=succes',
  '2026-11-14T09:05:02+01:00 srv-web-01 sudo utilisateur=amartin commande="journalctl --vacuum-time=1d" resultat=succes',
  '2026-11-14T09:06:30+01:00 bastion session=8812 utilisateur=amartin cible=srv-web-01 action=fermeture',
];

async function sha256(o: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', o));
}

/** h[0] = SHA-256(graine) ; h[i] = SHA-256(h[i-1] || ligne[i] + fin de ligne), en hexadécimal. */
export async function chainer(lignes: string[], graine = GRAINE): Promise<string[]> {
  const enc = new TextEncoder();
  let h = await sha256(enc.encode(graine));
  const res: string[] = [];
  for (const ligne of lignes) {
    const l = enc.encode(`${ligne}\n`);
    const tout = new Uint8Array(h.length + l.length);
    tout.set(h);
    tout.set(l, h.length);
    h = await sha256(tout);
    res.push([...h].map((o) => o.toString(16).padStart(2, '0')).join(''));
  }
  return res;
}

export interface Ancre {
  n: number;
  empreinte: string;
}
export type Verdict = { ok: boolean; message: string };

/** Contrôle avec la chaîne gardée sur la machine : première ligne altérée, ou longueur différente. */
export function verifierChaine(chaine: string[], calculees: string[]): Verdict {
  for (let i = 0; i < Math.min(chaine.length, calculees.length); i++) {
    if (chaine[i] !== calculees[i]) return { ok: false, message: `Altération : ligne ${i + 1} modifiée` };
  }
  if (chaine.length !== calculees.length) return { ok: false, message: `Altération : ${chaine.length} lignes scellées, ${calculees.length} présentes` };
  return { ok: true, message: `Intègre : ${calculees.length} lignes` };
}

/** Contrôle avec l'ancre déposée hors de la machine. */
export function verifierAncre(ancre: Ancre, calculees: string[]): Verdict {
  return calculees[ancre.n - 1] === ancre.empreinte
    ? { ok: true, message: 'Conforme à l’ancre' }
    : { ok: false, message: `Altération : ne correspond plus à l’ancre (ligne ${ancre.n})` };
}

// ---------------------------------------------------------------------------
// 28.4 Types d'audit
// ---------------------------------------------------------------------------

export type TypeAudit = 'interne' | 'client' | 'certification' | 'technique' | 'autorite';
export const TYPES_AUDIT: { cle: TypeAudit; libelle: string }[] = [
  { cle: 'interne', libelle: 'Audit interne' },
  { cle: 'client', libelle: 'Audit d’un client' },
  { cle: 'certification', libelle: 'Audit de certification' },
  { cle: 'technique', libelle: 'Audit technique' },
  { cle: 'autorite', libelle: 'Contrôle d’une autorité' },
];
export const SITUATIONS_AUDIT: ElementClassement<TypeAudit>[] = [
  { id: 'cnil', texte: 'Des agents de la CNIL demandent l’accès au registre et aux journaux', attendu: 'autorite', pourquoi: 'L’autorité a des pouvoirs d’enquête : on coopère, et on prévient tout de suite le délégué et le service juridique.' },
  { id: 'pentest', texte: 'Un prestataire tente d’entrer dans le réseau, avec votre accord signé', attendu: 'technique', pourquoi: 'C’est un test d’intrusion. Sans accord écrit, ce serait une infraction.' },
  { id: 'surveillance', texte: 'Un organisme accrédité revient un an après la délivrance du certificat', attendu: 'certification', pourquoi: 'C’est un audit de surveillance du cycle de trois ans.' },
  { id: 'collegue', texte: 'Une collègue d’un autre service vérifie vos procédures avant l’audit de mars', attendu: 'interne', pourquoi: 'Elle n’audite pas son propre travail : c’est la condition.' },
  { id: 'banque', texte: 'Une banque cliente envoie un cabinet vérifier les engagements de votre contrat', attendu: 'client', pourquoi: 'Le contrat fixe le périmètre, le préavis et la confidentialité.' },
];

// ---------------------------------------------------------------------------
// 28.5 Contrôle naïf ou contrôle strict du pare-feu
// ---------------------------------------------------------------------------

export type VerdictControle = 'CONFORME' | 'NON CONFORME' | 'INDÉTERMINÉ';
export interface SituationPareFeu {
  libelle: string;
  /** null : la commande n'a pas pu s'exécuter. */
  sortie: string | null;
  reel: string;
}
export const SITUATIONS_PAREFEU: SituationPareFeu[] = [
  { libelle: 'Pare-feu actif', sortie: 'Status: active', reel: 'protégé' },
  { libelle: 'Pare-feu désactivé', sortie: 'Status: inactive', reel: 'non protégé' },
  { libelle: 'Commande absente', sortie: null, reel: 'inconnu' },
];
/** grep -q "active" : cherche un mot n'importe où. */
export const controleNaif = (sortie: string | null): VerdictControle => (sortie?.includes('active') ? 'CONFORME' : 'NON CONFORME');
/** Ligne entière (grep -qx), et INDÉTERMINÉ si la commande a échoué. */
export function controleStrict(sortie: string | null): VerdictControle {
  if (sortie === null) return 'INDÉTERMINÉ';
  return sortie.split('\n').includes('Status: active') ? 'CONFORME' : 'NON CONFORME';
}

// ---------------------------------------------------------------------------
// 28.6 Quel mois collecter ?
// ---------------------------------------------------------------------------

/** Mois civil qui précède la date d'exécution, « AAAA-MM ». */
export function moisEcoule(t: number): string {
  const d = new Date(t);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
}
/** Ce que donne GNU « date -d 'last month' » : même jour un mois plus tôt, avec débordement. */
export function moisPiege(t: number): string {
  const d = new Date(t);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, d.getUTCDate())).toISOString().slice(0, 7);
}

// ---------------------------------------------------------------------------
// 28.7 Chiffres du rapport mensuel (novembre 2026)
// ---------------------------------------------------------------------------

export const RAPPORT = { jours: 30, indispoMin: 28, objectif: 99.9, sauvegardesOk: 29, sauvegardes: 30, serveurs: 12, controles: 6, nonConformes: 1 };
export const disponibilitePct = (minutes: number, jours: number) => 100 * (1 - minutes / (jours * 1440));
export const budgetMin = (objectifPct: number, jours: number) => ((100 - objectifPct) / 100) * jours * 1440;
