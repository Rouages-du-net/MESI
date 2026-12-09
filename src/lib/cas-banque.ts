// Calculs du chapitre 31 (cas : une banque en ligne).
//
// Fonctions pures : elles servent aux composants interactifs des pages du chapitre et sont
// vérifiées par tests/cas-banque.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Trois parties :
// 1. l'architecture : latence de validation et RPO selon la règle de réplication ;
// 2. un moteur pas à pas qui exécute deux sessions de base de données (verrous, transactions,
//    clé d'idempotence, interblocage) pour comparer des versions de l'opération de virement ;
// 3. DORA : classification d'un incident (règlement délégué (UE) 2024/1772, art. 8 et 9) et
//    délais de déclaration (règlement délégué (UE) 2025/301, art. 5).

import { allerRetourMinimalMs, budgetMinutes } from './dispo.ts';
import { ajouterHeures, ajouterUnMois } from './cycle-incident.ts';

// ===========================================================================
// 1. Le cas et son architecture
// ===========================================================================

export const CAS = {
  clients: 320_000,
  virementsInstantanesParMois: 1_200_000,
  /** Distance à vol d'oiseau entre le site A1 et les autres sites (km). */
  distancesKm: { A2: 25, A3: 35, B: 450, C: 700 },
  /** Objectif interne des API de paiement, sur 28 jours glissants. */
  objectifApi: 0.9995,
  fenetreJours: 28,
};

/** Débit moyen (par seconde) d'un volume mensuel, pour un mois de `jours` jours. */
export function parSeconde(parMois: number, jours = 30): number {
  return parMois / (jours * 86_400);
}

/** Durée (s) d'un traitement qui enchaîne `n` écritures confirmées une à une. */
export function dureeLotS(n: number, latenceMs: number): number {
  return (n * latenceMs) / 1000;
}

export type Lieu = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'C1';

/** Région de chaque emplacement : A (trois sites en Île-de-France), B (à 450 km), C (hypothétique). */
export const REGION: Record<Lieu, 'A' | 'B' | 'C'> = { A1: 'A', A2: 'A', A3: 'A', B1: 'B', B2: 'B', C1: 'C' };

/** Aller-retour minimal (ms) depuis A1, calculé avec la fonction du chapitre 21 (détour de 30 %). */
export function rttDepuisA1(lieu: Lieu, distanceB = CAS.distancesKm.B): number {
  const km: Record<Lieu, number> = {
    A1: 0,
    A2: CAS.distancesKm.A2,
    A3: CAS.distancesKm.A3,
    B1: distanceB,
    B2: distanceB,
    C1: CAS.distancesKm.C,
  };
  return allerRetourMinimalMs(km[lieu]);
}

/**
 * Règle de validation d'une écriture, le primaire (ou le meneur) étant en A1 :
 * - `any` : `ANY n (…)` de PostgreSQL, n confirmations parmi les membres, peu importe lesquelles ;
 * - `first` : `FIRST n (…)`, les n premiers membres connectés, dans l'ordre de la liste ;
 * - `majorite` : protocole de consensus, une majorité des votants (meneur compris) ;
 * - `aucune` : réplication uniquement asynchrone.
 */
export type Regle =
  | { type: 'any'; n: number; membres: Lieu[] }
  | { type: 'first'; n: number; membres: Lieu[] }
  | { type: 'majorite'; votants: Lieu[] }
  | { type: 'aucune' };

export interface OptionArchi {
  id: string;
  libelle: string;
  regle: Regle;
  /** Répliques asynchrones en plus (elles ne retardent pas la validation). */
  asynchrones: Lieu[];
  /** Ce que fait la règle quand le lien vers la région B est coupé (texte). */
  siLienBCoupe: string;
  /** Qui décide de la reprise après la perte de toute la région A (texte). */
  repriseRegionA: string;
}

export const OPTIONS: OptionArchi[] = [
  {
    id: 'A',
    libelle: 'A. Primaire en A1, ANY 1 (A2, A3), réplique asynchrone en B',
    regle: { type: 'any', n: 1, membres: ['A2', 'A3'] },
    asynchrones: ['B1'],
    siLienBCoupe: 'Aucun effet sur les écritures ; le retard de la réplique B s’accumule (alerte au-delà de 5 s).',
    repriseRegionA: 'Bascule décidée par la cellule de crise : promotion de la réplique B, puis rapprochement avec les systèmes amont.',
  },
  {
    id: 'B',
    libelle: 'B. Comme A, plus une réplique synchrone en B : FIRST 2 (B1, A2, A3)',
    regle: { type: 'first', n: 2, membres: ['B1', 'A2', 'A3'] },
    asynchrones: [],
    siLienBCoupe:
      'Les validations attendent B1 jusqu’à ce que le primaire constate la coupure (de l’ordre de la minute avec les réglages par défaut), puis A2 et A3 prennent le relais : le RPO régional n’est plus nul pendant la coupure.',
    repriseRegionA: 'Bascule décidée par la cellule de crise, sans perte : B1 avait tout reçu.',
  },
  {
    id: 'C3',
    libelle: 'C. Base distribuée, trois copies sur A1, A2, A3 (majorité 2)',
    regle: { type: 'majorite', votants: ['A1', 'A2', 'A3'] },
    asynchrones: [],
    siLienBCoupe: 'Aucun effet : aucune copie en B.',
    repriseRegionA: 'Impossible : toutes les copies étaient dans la région A. Il ne reste que les sauvegardes.',
  },
  {
    id: 'C5',
    libelle: 'C′. Base distribuée, cinq copies sur A1, A2, B1, B2 et une troisième région C1 (majorité 3)',
    regle: { type: 'majorite', votants: ['A1', 'A2', 'B1', 'B2', 'C1'] },
    asynchrones: [],
    siLienBCoupe:
      'A1, A2 et C1 forment encore une majorité : les écritures continuent, chacune attend C1 (700 km).',
    repriseRegionA: 'Automatique : B1, B2 et C1 forment une majorité et élisent un nouveau meneur.',
  },
];

export function trouverOption(id: string): OptionArchi {
  const o = OPTIONS.find((x) => x.id === id);
  if (!o) throw new RangeError(`Option inconnue : ${id}`);
  return o;
}

/** Toutes les combinaisons de k éléments. */
function combinaisons<T>(liste: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (liste.length < k) return [];
  const [tete, ...reste] = liste;
  return [...combinaisons(reste, k - 1).map((c) => [tete, ...c]), ...combinaisons(reste, k)];
}

/**
 * Délai d'attente des confirmations (ms), au-delà de l'écriture locale : le temps que la
 * confirmation la plus lente parmi celles qu'exige la règle revienne. `rtt` donne
 * l'aller-retour de chaque emplacement ; `connectes` ceux qui répondent (Infinity si la règle
 * ne peut pas être satisfaite : les validations restent bloquées).
 */
export function attenteConfirmationsMs(
  regle: Regle,
  rtt: (l: Lieu) => number,
  connectes: (l: Lieu) => boolean = () => true,
): number {
  switch (regle.type) {
    case 'aucune':
      return 0;
    case 'any': {
      const d = regle.membres.filter(connectes).map(rtt).sort((a, b) => a - b);
      return d.length >= regle.n ? d[regle.n - 1] : Infinity;
    }
    case 'first': {
      const choisis = regle.membres.filter(connectes).slice(0, regle.n);
      return choisis.length === regle.n ? Math.max(...choisis.map(rtt)) : Infinity;
    }
    case 'majorite': {
      const autres = regle.votants.filter((v) => v !== 'A1');
      const besoin = Math.floor(regle.votants.length / 2); // majorité − le meneur
      const d = autres.filter(connectes).map(rtt).sort((a, b) => a - b);
      return d.length >= besoin ? (besoin === 0 ? 0 : d[besoin - 1]) : Infinity;
    }
  }
}

/** Ensembles de copies qui peuvent détenir une écriture au moment où elle est confirmée. */
export function ensemblesConfirmants(regle: Regle): Lieu[][] {
  switch (regle.type) {
    case 'aucune':
      return [['A1']];
    case 'any':
      return combinaisons(regle.membres, regle.n).map((c) => ['A1' as Lieu, ...c]);
    case 'first':
      // Tous connectés : les n premiers. (Pendant une coupure, d'autres prennent le relais.)
      return [['A1' as Lieu, ...regle.membres.slice(0, regle.n)]];
    case 'majorite': {
      const autres = regle.votants.filter((v) => v !== 'A1');
      return combinaisons(autres, Math.floor(regle.votants.length / 2)).map((c) => ['A1' as Lieu, ...c]);
    }
  }
}

/**
 * RPO nul garanti face à la perte des emplacements `perdus` : toute écriture confirmée a au
 * moins une copie hors de la zone perdue, quelle que soit la combinaison qui l'a confirmée.
 */
export function rpoNulGaranti(regle: Regle, perdus: Lieu[]): boolean {
  return ensemblesConfirmants(regle).every((e) => e.some((l) => !perdus.includes(l)));
}

/** Pour une base par consensus : les survivants forment-ils encore une majorité ? */
export function majoriteSurvit(regle: Regle, perdus: Lieu[]): boolean | null {
  if (regle.type !== 'majorite') return null;
  const restants = regle.votants.filter((v) => !perdus.includes(v)).length;
  return restants >= Math.floor(regle.votants.length / 2) + 1;
}

export const SITE_A1: Lieu[] = ['A1'];
export const REGION_A: Lieu[] = ['A1', 'A2', 'A3'];

export interface BilanOption {
  option: OptionArchi;
  /** Validation d'une écriture : écriture locale + attente des confirmations (ms). */
  validationMs: number;
  /** Même chose quand le lien vers B est dégradé de `degradationMs` (aller-retour en plus). */
  validationDegradeeMs: number;
  /** Durée d'un lot de n écritures confirmées une à une (s). */
  lotS: number;
  rpoNulSite: boolean;
  rpoNulRegion: boolean;
}

export function bilanOption(
  option: OptionArchi,
  p: { distanceBKm: number; ecritureLocaleMs: number; degradationMs: number; lot: number },
): BilanOption {
  const rtt = (l: Lieu) => rttDepuisA1(l, p.distanceBKm);
  const rttDegrade = (l: Lieu) => rtt(l) + (REGION[l] === 'B' ? p.degradationMs : 0);
  const validationMs = p.ecritureLocaleMs + attenteConfirmationsMs(option.regle, rtt);
  return {
    option,
    validationMs,
    validationDegradeeMs: p.ecritureLocaleMs + attenteConfirmationsMs(option.regle, rttDegrade),
    lotS: dureeLotS(p.lot, validationMs),
    rpoNulSite: rpoNulGaranti(option.regle, SITE_A1),
    rpoNulRegion: rpoNulGaranti(option.regle, REGION_A),
  };
}

// ---------------------------------------------------------------------------
// Budget d'erreur face aux bascules (section 31.3)
// ---------------------------------------------------------------------------

/** Part (en %) d'un budget consommée par une panne totale de `minutes`. */
export function partDuBudgetPct(minutes: number, objectif: number, jours: number): number {
  return (minutes / budgetMinutes(objectif, jours)) * 100;
}

// ===========================================================================
// 2. Moteur pas à pas : deux sessions, des verrous, des transactions
// ===========================================================================

export type Op =
  | { k: 'begin' }
  | { k: 'commit' }
  /** Le client perd la connexion : la base annule la transaction en cours. */
  | { k: 'crash' }
  /** SELECT … FOR UPDATE sur un compte. */
  | { k: 'verrou'; compte: number }
  /** UPDATE comptes SET solde = solde + delta (verrouille la ligne). */
  | { k: 'maj'; compte: number; delta: number }
  /** Recherche de la clé d'idempotence parmi les virements validés. */
  | { k: 'cle'; cle: string }
  /** Contrôle de provision sur le compte débité. */
  | { k: 'provision'; compte: number; montant: number }
  /** INSERT INTO virements. */
  | { k: 'inserer'; cle: string; debit: number; credit: number; montant: number }
  /** Commentaire sans effet sur la base (le client attend, renvoie sa requête…). */
  | { k: 'note'; texte: string };

export interface Virement {
  id: number;
  cle: string;
  debit: number;
  credit: number;
  montant: number;
}

export type EtatSession = 'prete' | 'attente' | 'terminee' | 'erreur';

export interface Session {
  nom: string;
  ops: Op[];
  i: number;
  etat: EtatSession;
  enTransaction: boolean;
  /** Session dont on attend la fin (verrou ou clé en cours d'insertion). */
  attendSur?: number;
  /** Ordre d'entrée en attente (pour choisir la victime d'un interblocage). */
  attenteDepuis?: number;
  deltas: Record<number, number>;
  inseres: Virement[];
  /** Identifiant renvoyé au client, message d'erreur, ou rien. */
  resultat?: string;
}

export interface Simulation {
  soldes: Record<number, number>;
  decouverts: Record<number, number>;
  virements: Virement[];
  audit: number;
  /** Compte → session qui détient le verrou. */
  verrous: Record<number, number>;
  sessions: Session[];
  /** Ordre de passage imposé (indices des sessions) ; ensuite, chacun son tour. */
  plan: number[];
  p: number;
  prochainId: number;
  unique: boolean;
  horloge: number;
  journal: string[];
}

export function nouvelleSimulation(
  comptes: { id: number; solde: number; decouvert?: number }[],
  sessions: { nom: string; ops: Op[] }[],
  plan: number[],
  unique = true,
): Simulation {
  return {
    soldes: Object.fromEntries(comptes.map((c) => [c.id, c.solde])),
    decouverts: Object.fromEntries(comptes.map((c) => [c.id, c.decouvert ?? 0])),
    virements: [],
    audit: 0,
    verrous: {},
    sessions: sessions.map((s) => ({ ...s, i: 0, etat: 'prete', enTransaction: false, deltas: {}, inseres: [] })),
    plan,
    p: 0,
    prochainId: 1,
    unique,
    horloge: 0,
    journal: [],
  };
}

const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** Copie profonde (la simulation est petite) : chaque étape renvoie un nouvel état. */
function copier(s: Simulation): Simulation {
  return structuredClone(s);
}

function liberer(sim: Simulation, idx: number) {
  for (const [c, t] of Object.entries(sim.verrous)) if (t === idx) delete sim.verrous[Number(c)];
  sim.sessions.forEach((s) => {
    if (s.etat === 'attente' && s.attendSur === idx) {
      s.etat = 'prete';
      s.attendSur = undefined;
      s.attenteDepuis = undefined;
    }
  });
}

function valider(sim: Simulation, idx: number) {
  const s = sim.sessions[idx];
  for (const [c, d] of Object.entries(s.deltas)) sim.soldes[Number(c)] += d;
  sim.virements.push(...s.inseres);
  sim.audit += s.inseres.length;
  s.deltas = {};
  s.inseres = [];
  s.enTransaction = false;
  liberer(sim, idx);
}

function annuler(sim: Simulation, idx: number) {
  const s = sim.sessions[idx];
  s.deltas = {};
  s.inseres = [];
  s.enTransaction = false;
  liberer(sim, idx);
}

/** Solde vu par la session : valeur validée plus ses propres modifications. */
function soldeVu(sim: Simulation, idx: number, compte: number): number {
  return sim.soldes[compte] + (sim.sessions[idx].deltas[compte] ?? 0);
}

function attendre(sim: Simulation, idx: number, sur: number, quoi: string) {
  const s = sim.sessions[idx];
  s.etat = 'attente';
  s.attendSur = sur;
  s.attenteDepuis = ++sim.horloge;
  sim.journal.push(`${s.nom} attend ${sim.sessions[sur].nom} (${quoi}).`);
}

function finirEnErreur(sim: Simulation, idx: number, message: string) {
  const s = sim.sessions[idx];
  annuler(sim, idx);
  s.etat = 'erreur';
  s.resultat = message;
  sim.journal.push(`${s.nom} : ${message} ; la transaction est annulée.`);
}

/** Exécute l'opération courante de la session `idx` (qui doit être prête). */
function executer(sim: Simulation, idx: number) {
  const s = sim.sessions[idx];
  const op = s.ops[s.i];
  const auto = !s.enTransaction; // hors transaction : chaque ordre est validé aussitôt
  const n = s.nom;
  const avancer = () => {
    s.i++;
    if (s.i >= s.ops.length) {
      if (s.enTransaction) valider(sim, idx);
      s.etat = 'terminee';
      if (s.resultat === undefined) s.resultat = 'terminée';
    }
  };
  switch (op.k) {
    case 'note':
      sim.journal.push(`${n} : ${op.texte}`);
      avancer();
      return;
    case 'begin':
      s.enTransaction = true;
      sim.journal.push(`${n} : BEGIN.`);
      avancer();
      return;
    case 'commit':
      valider(sim, idx);
      sim.journal.push(`${n} : COMMIT ; les modifications deviennent visibles, les verrous sont libérés.`);
      avancer();
      return;
    case 'crash':
      if (s.enTransaction) {
        annuler(sim, idx);
        sim.journal.push(`${n} : connexion perdue ; la base annule la transaction en cours (rien n’a été validé).`);
      } else {
        sim.journal.push(`${n} : connexion perdue ; les ordres déjà exécutés hors transaction restent validés.`);
      }
      s.etat = 'erreur';
      s.resultat = 'connexion perdue : le client ne sait pas si le virement a eu lieu';
      return;
    case 'verrou':
    case 'maj': {
      const t = sim.verrous[op.compte];
      if (t !== undefined && t !== idx) {
        attendre(sim, idx, t, `verrou du compte ${op.compte}`);
        return;
      }
      if (op.k === 'verrou') {
        sim.verrous[op.compte] = idx;
        sim.journal.push(`${n} : SELECT … FOR UPDATE ; verrou posé sur le compte ${op.compte}.`);
      } else if (auto) {
        sim.soldes[op.compte] += op.delta;
        sim.journal.push(
          `${n} : UPDATE du compte ${op.compte} (${op.delta > 0 ? '+' : '−'}${euros(Math.abs(op.delta))}), validé aussitôt (hors transaction).`,
        );
      } else {
        sim.verrous[op.compte] = idx;
        s.deltas[op.compte] = (s.deltas[op.compte] ?? 0) + op.delta;
        sim.journal.push(
          `${n} : UPDATE du compte ${op.compte} (${op.delta > 0 ? '+' : '−'}${euros(Math.abs(op.delta))}) ; verrou posé, modification non encore validée.`,
        );
      }
      avancer();
      return;
    }
    case 'cle': {
      const v = sim.virements.find((x) => x.cle === op.cle);
      if (v) {
        if (s.enTransaction) valider(sim, idx);
        s.resultat = `virement n° ${v.id} renvoyé (déjà traité, aucun nouveau débit)`;
        s.etat = 'terminee';
        sim.journal.push(`${n} : la clé ${op.cle} existe déjà (virement n° ${v.id}) ; on renvoie ce résultat sans rien écrire.`);
        return;
      }
      sim.journal.push(`${n} : clé ${op.cle} introuvable parmi les virements validés ; on continue.`);
      avancer();
      return;
    }
    case 'provision': {
      const vu = soldeVu(sim, idx, op.compte);
      if (vu - op.montant < -sim.decouverts[op.compte]) {
        finirEnErreur(sim, idx, `provision insuffisante sur le compte ${op.compte}`);
        return;
      }
      sim.journal.push(`${n} : provision suffisante sur le compte ${op.compte} (${euros(vu)}).`);
      avancer();
      return;
    }
    case 'inserer': {
      if (sim.unique) {
        const autre = sim.sessions.findIndex((x, j) => j !== idx && x.inseres.some((v) => v.cle === op.cle));
        if (autre >= 0) {
          attendre(sim, idx, autre, `insertion de la même clé, non encore validée`);
          return;
        }
        if (sim.virements.some((v) => v.cle === op.cle)) {
          finirEnErreur(sim, idx, 'ERROR: duplicate key value violates unique constraint');
          return;
        }
      }
      const v: Virement = { id: sim.prochainId++, cle: op.cle, debit: op.debit, credit: op.credit, montant: op.montant };
      if (auto) {
        sim.virements.push(v);
        sim.audit++;
      } else s.inseres.push(v);
      s.resultat = `virement n° ${v.id}`;
      sim.journal.push(`${n} : INSERT du virement n° ${v.id} (clé ${op.cle}).`);
      avancer();
      return;
    }
  }
}

export function estFinie(sim: Simulation): boolean {
  return sim.sessions.every((s) => s.etat === 'terminee' || s.etat === 'erreur');
}

/**
 * Une étape : la session désignée par le plan exécute son opération ; si elle attend, l'autre
 * avance ; si toutes celles qui restent attendent, c'est un interblocage, et la base annule la
 * transaction de l'une d'elles (PostgreSQL annule celle qui détecte le cycle : en général la
 * première entrée en attente, dont le délai deadlock_timeout expire en premier).
 */
export function etape(etat: Simulation): Simulation {
  const sim = copier(etat);
  if (estFinie(sim)) return sim;
  const vivantes = sim.sessions.map((_, i) => i).filter((i) => !['terminee', 'erreur'].includes(sim.sessions[i].etat));
  let choix: number | undefined;
  while (sim.p < sim.plan.length && choix === undefined) {
    const c = sim.plan[sim.p];
    if (vivantes.includes(c)) choix = c;
    else sim.p++;
  }
  if (choix === undefined) choix = vivantes.find((i) => sim.sessions[i].etat === 'prete') ?? vivantes[0];
  if (sim.sessions[choix].etat === 'prete') {
    sim.p++;
    executer(sim, choix);
    return sim;
  }
  const autre = vivantes.find((i) => sim.sessions[i].etat === 'prete');
  if (autre !== undefined) {
    executer(sim, autre);
    return sim;
  }
  // Toutes attendent : interblocage. Victime : la première entrée en attente, dont le délai
  // deadlock_timeout expire en premier et qui découvre donc le cycle.
  const victime = vivantes.reduce((a, b) =>
    (sim.sessions[a].attenteDepuis ?? 0) <= (sim.sessions[b].attenteDepuis ?? 0) ? a : b,
  );
  sim.journal.push('La base détecte un interblocage : chaque session attend un verrou détenu par l’autre.');
  finirEnErreur(sim, victime, 'ERROR: deadlock detected');
  return sim;
}

/** Exécute jusqu'au bout (avec un garde-fou). */
export function executerTout(sim: Simulation, max = 200): Simulation {
  let s = sim;
  for (let k = 0; k < max && !estFinie(s); k++) s = etape(s);
  return s;
}

export function sommeSoldes(sim: Simulation): number {
  return Object.values(sim.soldes).reduce((a, b) => a + b, 0);
}

// ---------------------------------------------------------------------------
// Les scénarios du simulateur (section 31.4)
// ---------------------------------------------------------------------------

/** L'opération du livre, dans l'ordre de la fonction effectuer_virement. */
export function opsFonctionLivre(cle: string, debit: number, credit: number, montant: number): Op[] {
  return [
    { k: 'begin' },
    { k: 'verrou', compte: Math.min(debit, credit) },
    { k: 'verrou', compte: Math.max(debit, credit) },
    { k: 'cle', cle },
    { k: 'provision', compte: debit, montant },
    { k: 'inserer', cle, debit, credit, montant },
    { k: 'maj', compte: debit, delta: -montant },
    { k: 'maj', compte: credit, delta: montant },
  ];
}

export interface Version {
  id: string;
  libelle: string;
  creer: () => Simulation;
}

export interface Scenario {
  id: string;
  libelle: string;
  consigne: string;
  versions: Version[];
}

const COMPTES = () => [
  { id: 1, solde: 100 },
  { id: 2, solde: 50, decouvert: 200 },
];
const CLE = 'k-7f3a';

export const SCENARIOS: Scenario[] = [
  {
    id: 'double-envoi',
    libelle: 'Double envoi',
    consigne:
      'Le client vire 30 € du compte 1 au compte 2. La réponse se perd sur le réseau ; l’application renvoie la même requête.',
    versions: [
      {
        id: 'sans-cle',
        libelle: 'Sans clé d’idempotence',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              {
                nom: 'Envoi 1',
                ops: [
                  { k: 'begin' },
                  { k: 'provision', compte: 1, montant: 30 },
                  { k: 'inserer', cle: 'aléatoire-1', debit: 1, credit: 2, montant: 30 },
                  { k: 'maj', compte: 1, delta: -30 },
                  { k: 'maj', compte: 2, delta: 30 },
                  { k: 'commit' },
                  { k: 'note', texte: 'la réponse se perd ; au bout du délai d’attente, l’application renvoie la requête.' },
                ],
              },
              {
                nom: 'Envoi 2',
                ops: [
                  { k: 'begin' },
                  { k: 'provision', compte: 1, montant: 30 },
                  { k: 'inserer', cle: 'aléatoire-2', debit: 1, credit: 2, montant: 30 },
                  { k: 'maj', compte: 1, delta: -30 },
                  { k: 'maj', compte: 2, delta: 30 },
                  { k: 'commit' },
                ],
              },
            ],
            [0, 0, 0, 0, 0, 0, 0],
          ),
      },
      {
        id: 'livre',
        libelle: 'Fonction du livre (clé fournie par le client)',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              {
                nom: 'Envoi 1',
                ops: [
                  ...opsFonctionLivre(CLE, 1, 2, 30),
                  { k: 'commit' },
                  { k: 'note', texte: 'la réponse se perd ; au bout du délai d’attente, l’application renvoie la requête, avec la même clé.' },
                ],
              },
              { nom: 'Envoi 2', ops: [...opsFonctionLivre(CLE, 1, 2, 30), { k: 'commit' }] },
            ],
            Array(10).fill(0),
          ),
      },
    ],
  },
  {
    id: 'rejeu-concurrent',
    libelle: 'Rejeu concurrent',
    consigne:
      'Le second envoi part pendant que le premier n’a pas encore validé (nouvelle tentative automatique après un délai dépassé). Où vérifier la clé ?',
    versions: [
      {
        id: 'avant-sans-unique',
        libelle: 'Clé vérifiée avant le verrouillage, sans contrainte UNIQUE',
        creer: () => rejeuConcurrent('avant', false),
      },
      {
        id: 'avant-unique',
        libelle: 'Clé vérifiée avant le verrouillage, avec UNIQUE',
        creer: () => rejeuConcurrent('avant', true),
      },
      {
        id: 'livre',
        libelle: 'Fonction du livre : clé vérifiée après le verrouillage',
        creer: () => rejeuConcurrent('apres', true),
      },
    ],
  },
  {
    id: 'panne',
    libelle: 'Panne au milieu',
    consigne:
      'La connexion est coupée entre le débit et le crédit ; l’application, sans réponse, renvoie la requête.',
    versions: [
      {
        id: 'sans-transaction',
        libelle: 'Deux ordres UPDATE sans transaction, sans clé',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              {
                nom: 'Envoi 1',
                ops: [
                  { k: 'maj', compte: 1, delta: -30 },
                  { k: 'crash' },
                ],
              },
              {
                nom: 'Envoi 2',
                ops: [
                  { k: 'maj', compte: 1, delta: -30 },
                  { k: 'maj', compte: 2, delta: 30 },
                ],
              },
            ],
            [0, 0],
          ),
      },
      {
        id: 'livre',
        libelle: 'Fonction du livre : une transaction et une clé',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              { nom: 'Envoi 1', ops: [...opsFonctionLivre(CLE, 1, 2, 30).slice(0, 7), { k: 'crash' }] },
              { nom: 'Envoi 2', ops: [...opsFonctionLivre(CLE, 1, 2, 30), { k: 'commit' }] },
            ],
            Array(8).fill(0),
          ),
      },
    ],
  },
  {
    id: 'croises',
    libelle: 'Virements croisés',
    consigne:
      'Au même instant, le compte 1 vire 30 € au compte 2 et le compte 2 vire 20 € au compte 1. Les deux sessions avancent à tour de rôle.',
    versions: [
      {
        id: 'naif',
        libelle: 'Version naïve : débit, puis crédit',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              { nom: 'Virement 1→2', ops: [{ k: 'begin' }, { k: 'maj', compte: 1, delta: -30 }, { k: 'maj', compte: 2, delta: 30 }, { k: 'commit' }] },
              { nom: 'Virement 2→1', ops: [{ k: 'begin' }, { k: 'maj', compte: 2, delta: -20 }, { k: 'maj', compte: 1, delta: 20 }, { k: 'commit' }] },
            ],
            [0, 1, 0, 1, 0, 1, 0, 1],
          ),
      },
      {
        id: 'livre',
        libelle: 'Fonction du livre : plus petit identifiant verrouillé d’abord',
        creer: () =>
          nouvelleSimulation(
            COMPTES(),
            [
              { nom: 'Virement 1→2', ops: [...opsFonctionLivre('k-a', 1, 2, 30), { k: 'commit' }] },
              { nom: 'Virement 2→1', ops: [...opsFonctionLivre('k-b', 2, 1, 20), { k: 'commit' }] },
            ],
            Array(20)
              .fill(0)
              .map((_, i) => i % 2),
          ),
      },
    ],
  },
];

function rejeuConcurrent(position: 'avant' | 'apres', unique: boolean): Simulation {
  const fonction: Op[] =
    position === 'apres'
      ? opsFonctionLivre(CLE, 1, 2, 30)
      : [
          { k: 'begin' },
          { k: 'cle', cle: CLE },
          { k: 'verrou', compte: 1 },
          { k: 'verrou', compte: 2 },
          { k: 'provision', compte: 1, montant: 30 },
          { k: 'inserer', cle: CLE, debit: 1, credit: 2, montant: 30 },
          { k: 'maj', compte: 1, delta: -30 },
          { k: 'maj', compte: 2, delta: 30 },
        ];
  const avantCommit = fonction.length; // Envoi 1 exécute toute la fonction, puis attend
  return nouvelleSimulation(
    COMPTES(),
    [
      {
        nom: 'Envoi 1',
        ops: [...fonction, { k: 'note', texte: 'la transaction reste ouverte (traitement lent).' }, { k: 'commit' }],
      },
      { nom: 'Envoi 2', ops: [...fonction, { k: 'commit' }] },
    ],
    // Envoi 1 va jusqu'à la note, Envoi 2 démarre et avance tant qu'il peut, puis Envoi 1 valide.
    [...Array(avantCommit + 1).fill(0), 1, 1, 1, 0],
    unique,
  );
}

export function trouverScenario(id: string): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new RangeError(`Scénario inconnu : ${id}`);
  return s;
}

export interface Verdict {
  sommeAvant: number;
  sommeApres: number;
  /** Montant réellement sorti du compte 1 (positif = débité). */
  debitCompte1: number;
  virementsEnregistres: number;
  lignesAudit: number;
  resultats: { nom: string; resultat: string }[];
}

export function verdict(initial: Simulation, fin: Simulation): Verdict {
  return {
    sommeAvant: sommeSoldes(initial),
    sommeApres: sommeSoldes(fin),
    debitCompte1: initial.soldes[1] - fin.soldes[1],
    virementsEnregistres: fin.virements.length,
    lignesAudit: fin.audit,
    resultats: fin.sessions.map((s) => ({ nom: s.nom, resultat: s.resultat ?? 'non terminée' })),
  };
}

// ===========================================================================
// 3. DORA : classification et délais
// ===========================================================================

/**
 * Données d'un incident pour les critères du règlement délégué (UE) 2024/1772.
 * Les pourcentages sont des parts entre 0 et 1.
 */
export interface DonneesIncident {
  /** Art. 6 : services TIC soutenant des fonctions critiques ou importantes, ou services agréés. */
  serviceCritique: boolean;
  /** Art. 6 c) et 9.5 b) : accès réussi, malveillant et non autorisé susceptible d'entraîner des pertes de données. */
  accesMalveillant: boolean;
  clientsTouches: number;
  /** Clients qui utilisent le service touché. */
  clientsDuService: number;
  /** Transactions touchées / nombre moyen journalier de transactions du service. */
  partTransactions: number;
  /** Valeur des transactions touchées / valeur moyenne journalière. */
  partValeurTransactions: number;
  /** Art. 2 : médias, plaintes répétées, exigence réglementaire non tenue, perte de clients. */
  atteinteReputation: boolean;
  dureeIncidentH: number;
  /** Interruption du service soutenant une fonction critique ou importante. */
  interruptionServiceH: number;
  etatsMembres: number;
  /** Art. 9.5 a) : la perte de données nuit aux objectifs opérationnels ou réglementaires. */
  pertesDonneesGraves: boolean;
  coutsEuros: number;
}

export interface Seuil {
  critere: string;
  atteint: boolean;
  detail: string;
}

/** Seuils d'importance significative (règlement délégué (UE) 2024/1772, art. 9, § 1 à 6). */
export function seuilsAtteints(d: DonneesIncident): Seuil[] {
  const partClients = d.clientsDuService > 0 ? d.clientsTouches / d.clientsDuService : 0;
  return [
    {
      critere: 'Clients, contreparties et transactions',
      atteint:
        partClients > 0.1 || d.clientsTouches > 100_000 || d.partTransactions > 0.1 || d.partValeurTransactions > 0.1,
      detail: 'plus de 10 % des clients du service, ou plus de 100 000 clients, ou plus de 10 % des transactions journalières (en nombre ou en valeur)',
    },
    { critere: 'Atteinte à la réputation', atteint: d.atteinteReputation, detail: 'médias, plaintes répétées, exigence réglementaire non tenue, perte de clients' },
    {
      critere: 'Durée et interruption de service',
      atteint: d.dureeIncidentH > 24 || d.interruptionServiceH > 2,
      detail: 'incident de plus de 24 h, ou interruption de plus de 2 h d’un service soutenant une fonction critique',
    },
    { critere: 'Répartition géographique', atteint: d.etatsMembres >= 2, detail: 'incidence dans deux États membres ou plus' },
    {
      critere: 'Pertes de données',
      atteint: d.pertesDonneesGraves || d.accesMalveillant,
      detail: 'atteinte aux données qui nuit aux objectifs, ou accès malveillant réussi',
    },
    { critere: 'Conséquences économiques', atteint: d.coutsEuros > 100_000, detail: 'coûts et pertes de plus de 100 000 €' },
  ];
}

export interface Classification {
  majeur: boolean;
  seuils: Seuil[];
  raison: string;
}

/** Incident majeur (règlement délégué (UE) 2024/1772, art. 8, § 1). Les incidents récurrents (§ 2) ne sont pas traités. */
export function classerIncident(d: DonneesIncident): Classification {
  const seuils = seuilsAtteints(d);
  if (!d.serviceCritique) {
    return { majeur: false, seuils, raison: 'Aucun service critique touché : l’incident ne peut pas être majeur, quels que soient les autres seuils.' };
  }
  if (d.accesMalveillant) {
    return { majeur: true, seuils, raison: 'Service critique touché et accès malveillant réussi susceptible d’entraîner des pertes de données : majeur à lui seul.' };
  }
  const autres = seuils.filter((s) => s.atteint).length;
  return autres >= 2
    ? { majeur: true, seuils, raison: `Service critique touché et ${autres} seuils atteints (il en faut au moins deux).` }
    : { majeur: false, seuils, raison: `Service critique touché, mais ${autres} seuil${autres > 1 ? 's' : ''} atteint${autres > 1 ? 's' : ''} : il en faut au moins deux.` };
}

/** Dimanche de Pâques (calendrier grégorien, algorithme dit « de Meeus »), en ms UTC. */
export function paques(annee: number): number {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31);
  const jour = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(annee, mois - 1, jour);
}

const JOUR = 86_400_000;

/** Jours fériés légaux en France métropolitaine (hors jours propres à l'Alsace-Moselle). */
export function joursFeries(annee: number): number[] {
  const p = paques(annee);
  const fixe = (m: number, j: number) => Date.UTC(annee, m - 1, j);
  return [
    fixe(1, 1),
    p + 1 * JOUR, // lundi de Pâques
    fixe(5, 1),
    fixe(5, 8),
    p + 39 * JOUR, // Ascension
    p + 50 * JOUR, // lundi de Pentecôte
    fixe(7, 14),
    fixe(8, 15),
    fixe(11, 1),
    fixe(11, 11),
    fixe(12, 25),
  ];
}

export function estJourOuvrable(t: number): boolean {
  const d = new Date(t);
  const jour = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const js = d.getUTCDay();
  return js !== 0 && js !== 6 && !joursFeries(d.getUTCFullYear()).includes(jour);
}

/** Midi du jour ouvrable suivant. */
export function midiJourOuvrableSuivant(t: number): number {
  const d = new Date(t);
  let jour = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + JOUR;
  while (!estJourOuvrable(jour)) jour += JOUR;
  return jour + 12 * 3_600_000;
}

export type TypeEntite = 'etablissement-credit' | 'autre';

export interface EcheanceDora {
  etape: 'initiale' | 'intermediaire' | 'finale';
  libelle: string;
  /** Échéance du règlement délégué (UE) 2025/301, art. 5, § 1 et 2. */
  limite: number;
  /** Échéance repoussée à midi le jour ouvrable suivant (art. 5, § 4), si elle s'applique. */
  limiteReportee: number | null;
  depart: string;
}

/**
 * Délais de déclaration d'un incident majeur (règlement délégué (UE) 2025/301, art. 5) :
 * - notification initiale : 4 h après la classification comme majeur et au plus tard 24 h après
 *   la prise de connaissance (§ 1 a) ; si la classification intervient après ces 24 h, 4 h après
 *   la classification (§ 2) ;
 * - rapport intermédiaire : 72 h après la soumission de la notification initiale (§ 1 b) ;
 * - rapport final : un mois après le rapport intermédiaire ou sa dernière mise à jour (§ 1 c) ;
 * - échéance un samedi, un dimanche ou un jour férié : midi le jour ouvrable suivant (§ 4), sauf
 *   pour la notification initiale et le rapport intermédiaire des établissements de crédit et de
 *   quelques autres entités (§ 5).
 * Les dates d'envoi réelles, si elles sont connues, servent de point de départ aux étapes suivantes.
 */
export function echeancesDora(p: {
  connaissance: number;
  classification: number;
  entite: TypeEntite;
  envoiInitiale?: number;
  envoiIntermediaire?: number;
}): EcheanceDora[] {
  const { connaissance, classification } = p;
  const limiteInitiale =
    classification - connaissance <= 24 * 3_600_000
      ? Math.min(ajouterHeures(classification, 4), ajouterHeures(connaissance, 24))
      : ajouterHeures(classification, 4);
  const report = (t: number, etape: EcheanceDora['etape']) => {
    if (estJourOuvrable(t)) return null;
    if (p.entite === 'etablissement-credit' && etape !== 'finale') return null;
    return midiJourOuvrableSuivant(t);
  };
  const initiale = p.envoiInitiale ?? limiteInitiale;
  const limiteInter = ajouterHeures(initiale, 72);
  const inter = p.envoiIntermediaire ?? limiteInter;
  const limiteFinale = ajouterUnMois(inter);
  return [
    {
      etape: 'initiale',
      libelle: 'Notification initiale',
      limite: limiteInitiale,
      limiteReportee: report(limiteInitiale, 'initiale'),
      depart:
        classification - connaissance <= 24 * 3_600_000
          ? '4 h après la classification, et au plus tard 24 h après la prise de connaissance'
          : 'classification plus de 24 h après la prise de connaissance : 4 h après la classification',
    },
    {
      etape: 'intermediaire',
      libelle: 'Rapport intermédiaire',
      limite: limiteInter,
      limiteReportee: report(limiteInter, 'intermediaire'),
      depart: p.envoiInitiale === undefined ? '72 h après la notification initiale (supposée envoyée à sa limite)' : '72 h après l’envoi de la notification initiale',
    },
    {
      etape: 'finale',
      libelle: 'Rapport final',
      limite: limiteFinale,
      limiteReportee: report(limiteFinale, 'finale'),
      depart:
        p.envoiIntermediaire === undefined
          ? 'un mois après le rapport intermédiaire (supposé envoyé à sa limite)'
          : 'un mois après l’envoi du rapport intermédiaire (ou de sa dernière mise à jour)',
    },
  ];
}

// ---------------------------------------------------------------------------
// L'incident carte du jeudi 18 juin 2026 (section 31.7)
// ---------------------------------------------------------------------------

const t = (j: number, mo: number, h: number, mi: number) => Date.UTC(2026, mo - 1, j, h, mi);

export const INCIDENT_CARTE = {
  debut: t(18, 6, 19, 42),
  retablissement: t(18, 6, 20, 29),
  classification: t(18, 6, 20, 55),
  notificationInitiale: t(18, 6, 22, 40),
  rapportIntermediaire: t(20, 6, 17, 0),
  rapportFinal: t(15, 7, 10, 0),
  donnees: {
    serviceCritique: true,
    accesMalveillant: false,
    clientsTouches: 320_000,
    clientsDuService: 320_000,
    partTransactions: 0.06,
    partValeurTransactions: 0.05,
    atteinteReputation: true,
    dureeIncidentH: 47 / 60,
    interruptionServiceH: 47 / 60,
    etatsMembres: 1,
    pertesDonneesGraves: false,
    coutsEuros: 40_000,
  } satisfies DonneesIncident,
};

/** La question 4 : incident d'un samedi soir, classé majeur le dimanche matin. */
export const INCIDENT_SAMEDI = {
  connaissance: t(12, 9, 23, 0),
  classification: t(13, 9, 9, 0),
};
