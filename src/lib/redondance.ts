// Calculs du chapitre 22 : RAID et reconstruction, durée d'une bascule, quorum, déploiements.
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/redondance.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions : capacités en téraoctets décimaux (1 To = 10^12 octets), débits en Mo/s
// (10^6 octets par seconde), durées en heures sauf mention « S » (secondes) dans le nom.

// ---------------------------------------------------------------------------
// RAID
// ---------------------------------------------------------------------------

export type NiveauRaid = '0' | '1' | '5' | '6' | '10';

export interface BilanRaid {
  /** Le nombre de disques convient-il à ce niveau ? */
  valide: boolean;
  disquesMin: number;
  /** Capacité utile, en To. */
  capaciteUtile: number;
  /** Pannes de disque supportées quels que soient les disques touchés. */
  pannesGaranties: number;
  /** Pannes supportées dans le meilleur cas (RAID 1 et 10 : une par miroir). */
  pannesAuMieux: number;
  /** Volume à relire sur les disques restants pour reconstruire un disque, en To. */
  aRelirePourReconstruire: number;
}

/**
 * Bilan d'une grappe de `n` disques de `tailleTo` To.
 * RAID 1 : tous les disques en miroir (n ≥ 2). RAID 10 : paires en miroir, puis agrégées
 * (n pair ≥ 4).
 */
export function bilanRaid(niveau: NiveauRaid, n: number, tailleTo: number): BilanRaid {
  const min = { '0': 2, '1': 2, '5': 3, '6': 4, '10': 4 }[niveau];
  const valide = Number.isInteger(n) && n >= min && tailleTo > 0 && (niveau !== '10' || n % 2 === 0);
  if (!valide) {
    return { valide, disquesMin: min, capaciteUtile: NaN, pannesGaranties: NaN, pannesAuMieux: NaN, aRelirePourReconstruire: NaN };
  }
  switch (niveau) {
    case '0':
      return { valide, disquesMin: min, capaciteUtile: n * tailleTo, pannesGaranties: 0, pannesAuMieux: 0, aRelirePourReconstruire: NaN };
    case '1':
      return { valide, disquesMin: min, capaciteUtile: tailleTo, pannesGaranties: n - 1, pannesAuMieux: n - 1, aRelirePourReconstruire: tailleTo };
    case '5':
      return { valide, disquesMin: min, capaciteUtile: (n - 1) * tailleTo, pannesGaranties: 1, pannesAuMieux: 1, aRelirePourReconstruire: (n - 1) * tailleTo };
    case '6':
      return { valide, disquesMin: min, capaciteUtile: (n - 2) * tailleTo, pannesGaranties: 2, pannesAuMieux: 2, aRelirePourReconstruire: (n - 1) * tailleTo };
    case '10':
      return { valide, disquesMin: min, capaciteUtile: (n / 2) * tailleTo, pannesGaranties: 1, pannesAuMieux: n / 2, aRelirePourReconstruire: tailleTo };
  }
}

/** Durée (h) pour réécrire un disque de `tailleTo` To à `debitMoS` Mo/s. */
export function dureeReconstructionH(tailleTo: number, debitMoS: number): number {
  if (debitMoS <= 0) return Infinity;
  return (tailleTo * 1e6) / debitMoS / 3600;
}

/**
 * Probabilité de rencontrer au moins une erreur de lecture irrécupérable (URE) en lisant
 * `to` téraoctets, pour un taux annoncé d'une erreur pour `bitsParErreur` bits lus
 * (10^14 pour les disques grand public, 10^15 pour beaucoup de disques d'entreprise).
 * Le taux des fiches techniques est un maximum garanti : la réalité est souvent meilleure.
 */
export function probaUre(to: number, bitsParErreur = 1e14): number {
  const bits = to * 1e12 * 8;
  return -Math.expm1(bits * Math.log1p(-1 / bitsParErreur));
}

/**
 * Probabilité qu'au moins un des `disques` restants tombe en panne pendant `heures`, pour un
 * taux de panne annuel `tauxAnnuel` (par exemple 0,015 pour 1,5 %), pannes indépendantes.
 * Hypothèse optimiste : des disques du même lot, aussi usés, sollicités par la reconstruction,
 * tombent plus souvent ensemble.
 */
export function probaPanneDisquePendant(disques: number, heures: number, tauxAnnuel: number): number {
  const lambdaParHeure = -Math.log1p(-tauxAnnuel) / 8760;
  return -Math.expm1(-disques * lambdaParHeure * heures);
}

// ---------------------------------------------------------------------------
// Durée d'une bascule
// ---------------------------------------------------------------------------

export interface ParametresBascule {
  /** Intervalle entre deux vérifications de santé (s). */
  intervalleS: number;
  /** Nombre d'échecs consécutifs avant de déclarer la panne. */
  seuil: number;
  /** Délai d'attente d'une vérification avant de la compter en échec (s). */
  delaiVerificationS: number;
  /** Prise de rôle : promotion d'une réplique, démarrage du service (s). */
  promotionS: number;
  /** Redirection des clients : annonce ARP (≈ 1 s), TTL DNS, mise à jour du répartiteur (s). */
  redirectionS: number;
}

export interface EtapeBascule {
  nom: string;
  secondes: number;
}

/**
 * Étapes d'une bascule automatique, au pire : la panne survient juste après une vérification
 * réussie ; il faut ensuite `seuil` vérifications en échec, la dernière attendant son délai
 * (un service figé ne refuse pas la connexion : il ne répond pas).
 */
export function etapesBascule(p: ParametresBascule): EtapeBascule[] {
  const detection = p.seuil * p.intervalleS + p.delaiVerificationS;
  return [
    { nom: 'Détection', secondes: detection },
    { nom: 'Prise de rôle', secondes: p.promotionS },
    { nom: 'Redirection des clients', secondes: p.redirectionS },
  ];
}

export function totalS(etapes: EtapeBascule[]): number {
  return etapes.reduce((s, e) => s + e.secondes, 0);
}

/** Plus longue coupure du lien de surveillance qui ne provoque PAS de bascule (s). */
export function coupureToleree(intervalleS: number, seuil: number): number {
  return (seuil - 1) * intervalleS;
}

// ---------------------------------------------------------------------------
// Quorum
// ---------------------------------------------------------------------------

/** Majorité stricte de `votants` votes. */
export function majorite(votants: number): number {
  return Math.floor(votants / 2) + 1;
}

export interface Groupe {
  nom: string;
  noeuds: number;
  /** Le témoin (un vote sans données) est-il du côté de ce groupe ? */
  temoin?: boolean;
}

export interface IssuePartition {
  /** Votes disponibles dans chaque groupe. */
  votes: number[];
  /** Groupes qui gardent la majorité et peuvent rester ou devenir actifs. */
  actifsAvecQuorum: string[];
  /** Sans règle de quorum, chaque groupe qui a au moins un nœud se déclare actif. */
  actifsSansQuorum: string[];
}

/**
 * Après une coupure du réseau qui sépare le cluster en groupes, qui a encore le quorum ?
 * Avec `avecTemoin`, le témoin compte pour un vote dans le total, et pour le groupe qui le
 * joint encore (aucun, s'il est lui-même isolé).
 */
export function issuePartition(groupes: Groupe[], avecTemoin = false): IssuePartition {
  const votes = groupes.map((g) => g.noeuds + (avecTemoin && g.temoin ? 1 : 0));
  const total = groupes.reduce((s, g) => s + g.noeuds, 0) + (avecTemoin ? 1 : 0);
  const seuil = majorite(total);
  return {
    votes,
    actifsAvecQuorum: groupes.filter((_, i) => votes[i] >= seuil).map((g) => g.nom),
    actifsSansQuorum: groupes.filter((g) => g.noeuds > 0).map((g) => g.nom),
  };
}

/** Nombre de pannes (nœuds perdus) qu'un cluster de `votants` votes supporte en gardant le quorum. */
export function pannesSupportees(votants: number): number {
  return votants - majorite(votants);
}

// ---------------------------------------------------------------------------
// Déploiements
// ---------------------------------------------------------------------------

/**
 * Requêtes en erreur reçues par les utilisateurs pendant un déploiement défectueux :
 * trafic (requêtes/s) × part exposée × durée avant le retour arrière × taux d'erreur.
 */
export function requetesEnErreur(
  requetesParS: number,
  partExposee: number,
  minutes: number,
  tauxErreur: number,
): number {
  return requetesParS * 60 * minutes * partExposee * tauxErreur;
}
