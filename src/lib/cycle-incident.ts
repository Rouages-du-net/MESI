// Calculs du chapitre 17 : cycle de vie d'un incident (partie V du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/cycle-incident.test.ts (npm test). Toute valeur chiffrée citée dans une
// page doit pouvoir être recalculée ici.
//
// Conventions :
// - les dates et heures saisies sont des heures « murales » (heure de Paris lue sur une montre) ;
//   elles sont représentées en millisecondes comme si c'était de l'UTC, ce qui rend les calculs
//   indépendants du fuseau du navigateur. Les changements d'heure ne sont donc pas pris en
//   compte (écart d'une heure au plus, deux nuits par an) ;
// - les durées des indicateurs sont en minutes.

// ---------------------------------------------------------------------------
// Vocabulaire : trier des situations (section 17.1, exercice 17.1)
// ---------------------------------------------------------------------------

export type Nature =
  | 'evenement'
  | 'alerte'
  | 'incident'
  | 'incident-securite'
  | 'incident-et-probleme'
  | 'probleme'
  | 'demande';

export const NATURES: { cle: Nature; libelle: string }[] = [
  { cle: 'evenement', libelle: 'Événement' },
  { cle: 'alerte', libelle: 'Alerte (à qualifier)' },
  { cle: 'incident', libelle: 'Incident' },
  { cle: 'incident-securite', libelle: 'Incident de sécurité' },
  { cle: 'incident-et-probleme', libelle: 'Incident, et problème à ouvrir' },
  { cle: 'probleme', libelle: 'Problème' },
  { cle: 'demande', libelle: 'Demande de service' },
];

export interface CasTri {
  id: string;
  situation: string;
  attendu: Nature;
  /** Première action attendue. */
  action: string;
  /** Pourquoi c'est cette nature, et le piège éventuel. */
  pourquoi: string;
}

export const CAS_TRI: CasTri[] = [
  {
    id: 'droits',
    situation: 'Un utilisateur demande l’accès au dossier partagé de son nouveau service.',
    attendu: 'demande',
    action: 'Circuit standard d’attribution des droits, avec validation du responsable.',
    pourquoi: 'Rien n’est cassé : c’est une demande prévue dans le fonctionnement normal du service.',
  },
  {
    id: 'export',
    situation:
      'L’application de gestion commerciale affiche une erreur à chaque export PDF depuis ce matin, pour tout le monde.',
    attendu: 'incident',
    action: 'Qualifier (impact selon l’usage de l’export) et demander « qu’est-ce qui a changé depuis hier ? ».',
    pourquoi: 'Une fonction est indisponible pour tous : interruption non planifiée d’une partie du service.',
  },
  {
    id: 'disque-lundi',
    situation: 'Pour la troisième fois ce mois-ci, le serveur de fichiers sature son disque le lundi matin.',
    attendu: 'incident-et-probleme',
    action:
      'Libérer de l’espace pour rétablir le service, puis ouvrir un problème si ce n’est déjà fait.',
    pourquoi:
      'L’occurrence du jour est un incident ; trois occurrences signalent une cause commune (rotation des journaux, sauvegarde mal placée, traitement du week-end).',
  },
  {
    id: 'repartiteur',
    situation:
      'La supervision signale qu’un des deux répartiteurs de charge ne répond plus ; le site fonctionne normalement.',
    attendu: 'incident',
    action: 'Ouvrir un incident de priorité basse ou moyenne, à traiter rapidement.',
    pourquoi:
      'Aucun utilisateur ne voit rien, mais la redondance est perdue : la prochaine panne sera visible.',
  },
  {
    id: 'hameconnage',
    situation: 'Un utilisateur a reçu un courriel suspect et a cliqué sur le lien avant de s’en rendre compte.',
    attendu: 'incident-securite',
    action:
      'Isoler le poste du réseau sans l’éteindre, prévenir le responsable de la sécurité, changer le mot de passe depuis un autre poste.',
    pourquoi:
      'Compromission possible. Si des données personnelles ont pu être atteintes, le délai de 72 heures du RGPD court déjà.',
  },
  {
    id: 'disque-81',
    situation: 'Le système de fichiers /var d’un serveur passe de 80 à 81 % d’occupation.',
    attendu: 'evenement',
    action: 'Rien : l’événement est enregistré par la supervision.',
    pourquoi: 'Un changement d’état significatif, mais qui ne demande l’attention de personne.',
  },
  {
    id: 'disque-90',
    situation:
      'À 3 h, le téléphone d’astreinte sonne : « /var au-dessus de 90 % depuis 10 min sur le serveur de paie ».',
    attendu: 'alerte',
    action:
      'Examiner et décider : la croissance menace-t-elle le service avant le matin ? Si oui, ouvrir un incident.',
    pourquoi:
      'Une alerte demande l’attention d’une personne, qui la qualifie. Elle peut devenir un incident, ou se révéler une fausse alerte à corriger.',
  },
  {
    id: 'mot-de-passe',
    situation: '« Je n’arrive pas à me connecter. » Après deux questions : l’utilisateur a oublié son mot de passe.',
    attendu: 'demande',
    action: 'Réinitialisation selon le circuit standard (vérification d’identité).',
    pourquoi:
      'La même phrase aurait signalé un incident si le serveur d’authentification était en panne : on qualifie avant de classer.',
  },
  {
    id: 'fuite',
    situation:
      'Le portail tombe chaque semaine faute de mémoire ; un redémarrage le rétablit à chaque fois. Personne n’a cherché pourquoi.',
    attendu: 'probleme',
    action: 'Ouvrir un problème pour trouver la cause (fuite mémoire ?) et documenter le contournement.',
    pourquoi:
      'Chaque chute est un incident déjà traité ; ce qui manque, c’est la recherche de la cause commune.',
  },
];

export interface CorrectionTri {
  justes: number;
  repondues: number;
  total: number;
  details: { id: string; reponse: Nature | ''; juste: boolean }[];
}

/** Compare les réponses (identifiant du cas → nature choisie) aux natures attendues. */
export function corrigerTri(reponses: Record<string, Nature | ''>, cas: CasTri[] = CAS_TRI): CorrectionTri {
  const details = cas.map((c) => {
    const reponse = reponses[c.id] ?? '';
    return { id: c.id, reponse, juste: reponse === c.attendu };
  });
  return {
    justes: details.filter((d) => d.juste).length,
    repondues: details.filter((d) => d.reponse !== '').length,
    total: cas.length,
    details,
  };
}

// ---------------------------------------------------------------------------
// Dates et heures murales
// ---------------------------------------------------------------------------

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;

/**
 * Lit « 2026-03-02 09:10 » (ou « 2026-03-02T09:10 », format des champs datetime-local).
 * Renvoie des millisecondes « murales » ou NaN si la saisie est illisible ou impossible
 * (31 février, 25:00).
 */
export function lireDateHeure(saisie: string): number {
  const m = /^\s*(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})\s*$/.exec(saisie);
  if (!m) return NaN;
  const [a, mo, j, h, mi] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || h > 23 || mi > 59) return NaN;
  const t = Date.UTC(a, mo - 1, j, h, mi);
  if (new Date(t).getUTCDate() !== j) return NaN;
  return t;
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];
const deux = (n: number) => String(n).padStart(2, '0');

/** « lundi 9 mars 2026 à 17:30 » */
export function formatDateHeure(t: number): string {
  const d = new Date(t);
  return `${JOURS[d.getUTCDay()]} ${d.getUTCDate()} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()} à ${deux(d.getUTCHours())}:${deux(d.getUTCMinutes())}`;
}

/** Valeur d'un champ datetime-local : « 2026-03-09T17:30 ». */
export function versChampDateHeure(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}T${deux(d.getUTCHours())}:${deux(d.getUTCMinutes())}`;
}

export function ajouterHeures(t: number, heures: number): number {
  return t + heures * HEURE;
}

/**
 * Ajoute un mois calendaire : même quantième le mois suivant, ramené au dernier jour du mois
 * s'il n'existe pas (31 janvier → 28 ou 29 février), à la même heure.
 */
export function ajouterUnMois(t: number): number {
  const d = new Date(t);
  const a = d.getUTCFullYear();
  const mo = d.getUTCMonth() + 1;
  const dernier = new Date(Date.UTC(a, mo + 1, 0)).getUTCDate();
  return Date.UTC(a, mo, Math.min(d.getUTCDate(), dernier), d.getUTCHours(), d.getUTCMinutes());
}

/** Différence en minutes entre deux instants. */
export function minutesEntre(debut: number, fin: number): number {
  return (fin - debut) / MINUTE;
}

// ---------------------------------------------------------------------------
// Délais de notification (section 17.8)
// ---------------------------------------------------------------------------

export type Regime = 'rgpd' | 'nis2' | 'dora' | 'assurance';

export interface ParametresNotification {
  /** Moment où l'organisation a connaissance de l'incident (ou de la violation). */
  connaissance: number;
  regimes: Regime[];
  /** NIS 2 : moment où la notification d'incident a réellement été envoyée (par défaut, à l'échéance de 72 h). */
  notificationNis2?: number;
  /** DORA : moment où l'incident est classé majeur (par défaut, au moment de la connaissance). */
  classificationDora?: number;
  /** DORA : moment où la notification initiale a réellement été envoyée (par défaut, à son échéance). */
  initialeDora?: number;
  /** DORA : moment où le dernier rapport intermédiaire a été envoyé (par défaut, à son échéance). */
  intermediaireDora?: number;
}

export interface Echeance {
  regime: Regime;
  quoi: string;
  aQui: string;
  /** Instant limite, ou null quand le texte ne fixe pas de délai chiffré. */
  limite: number | null;
  /** Point de départ du délai, en clair. */
  depart: string;
}

/**
 * Échéances de notification à partir de la prise de connaissance.
 * - RGPD, art. 33 : autorité de contrôle dans les meilleurs délais et, si possible, 72 h au plus
 *   tard après en avoir pris connaissance ; art. 34 : personnes concernées dans les meilleurs délais
 *   si le risque est élevé.
 * - NIS 2, art. 23 §4 : alerte précoce sous 24 h et notification sous 72 h après avoir eu
 *   connaissance de l'incident important ; rapport final au plus tard un mois après la
 *   notification d'incident.
 * - DORA, art. 19 et règlement délégué (UE) 2025/301, art. 5 : notification initiale dans les
 *   4 h suivant la classification comme majeur, au plus tard 24 h après la prise de connaissance
 *   (art. 5 § 2 : 4 h après la classification si celle-ci intervient plus de 24 h après) ;
 *   rapport intermédiaire sous 72 h après la notification initiale ; rapport final un mois au plus
 *   tard après le dernier rapport intermédiaire.
 * - Code des assurances, art. L. 12-10-1 : plainte au plus tard 72 h après la connaissance de
 *   l'atteinte, pour être indemnisé par l'assurance cyber.
 */
export function echeancesNotification(p: ParametresNotification): Echeance[] {
  const c = p.connaissance;
  const res: Echeance[] = [];
  if (p.regimes.includes('rgpd')) {
    res.push({
      regime: 'rgpd',
      quoi: 'Notification de la violation de données personnelles',
      aQui: 'CNIL',
      limite: ajouterHeures(c, 72),
      depart: 'prise de connaissance de la violation',
    });
    res.push({
      regime: 'rgpd',
      quoi: 'Information des personnes concernées, si le risque est élevé',
      aQui: 'Personnes concernées',
      limite: null,
      depart: 'dans les meilleurs délais',
    });
  }
  if (p.regimes.includes('nis2')) {
    const echeanceNotif = ajouterHeures(c, 72);
    const notif = p.notificationNis2 ?? echeanceNotif;
    res.push({
      regime: 'nis2',
      quoi: 'Alerte précoce',
      aQui: 'ANSSI (CSIRT national)',
      limite: ajouterHeures(c, 24),
      depart: 'prise de connaissance de l’incident important',
    });
    res.push({
      regime: 'nis2',
      quoi: 'Notification d’incident',
      aQui: 'ANSSI (CSIRT national)',
      limite: echeanceNotif,
      depart: 'prise de connaissance de l’incident important',
    });
    res.push({
      regime: 'nis2',
      quoi: 'Rapport final',
      aQui: 'ANSSI (CSIRT national)',
      limite: ajouterUnMois(notif),
      depart:
        p.notificationNis2 === undefined
          ? 'notification d’incident (supposée envoyée à sa date limite)'
          : 'notification d’incident, à la date où elle a été envoyée',
    });
  }
  if (p.regimes.includes('dora')) {
    const classification = p.classificationDora ?? c;
    // Art. 5 § 1 : 4 h après la classification, au plus tard 24 h après la prise de connaissance ;
    // art. 5 § 2 : classification faite plus de 24 h après, la limite est alors 4 h après elle.
    const echeanceInitiale =
      classification > ajouterHeures(c, 24)
        ? ajouterHeures(classification, 4)
        : Math.min(ajouterHeures(classification, 4), ajouterHeures(c, 24));
    const initiale = p.initialeDora ?? echeanceInitiale;
    const echeanceInter = ajouterHeures(initiale, 72);
    const inter = p.intermediaireDora ?? echeanceInter;
    res.push({
      regime: 'dora',
      quoi: 'Notification initiale',
      aQui: 'Autorité compétente (ACPR ou AMF)',
      limite: echeanceInitiale,
      depart: '4 h après la classification comme majeur, et au plus tard 24 h après la prise de connaissance (4 h après la classification si elle intervient plus tard)',
    });
    res.push({
      regime: 'dora',
      quoi: 'Rapport intermédiaire',
      aQui: 'Autorité compétente (ACPR ou AMF)',
      limite: echeanceInter,
      depart:
        p.initialeDora === undefined
          ? 'notification initiale (supposée envoyée à sa date limite)'
          : 'notification initiale, à la date où elle a été envoyée',
    });
    res.push({
      regime: 'dora',
      quoi: 'Rapport final',
      aQui: 'Autorité compétente (ACPR ou AMF)',
      limite: ajouterUnMois(inter),
      depart:
        p.intermediaireDora === undefined
          ? 'dernier rapport intermédiaire (supposé envoyé à sa date limite)'
          : 'dernier rapport intermédiaire, à la date où il a été envoyé',
    });
  }
  if (p.regimes.includes('assurance')) {
    res.push({
      regime: 'assurance',
      quoi: 'Dépôt de plainte (condition d’indemnisation par l’assurance cyber)',
      aQui: 'Police ou gendarmerie',
      limite: ajouterHeures(c, 72),
      depart: 'connaissance de l’atteinte',
    });
  }
  // Ordre chronologique, les échéances sans délai chiffré en tête : elles sont « au plus vite ».
  return res.sort((x, y) => (x.limite ?? -Infinity) - (y.limite ?? -Infinity));
}

/** Le jour de la semaine (0 = dimanche) tombe-t-il un week-end ? */
export function estWeekEnd(t: number): boolean {
  const j = new Date(t).getUTCDay();
  return j === 0 || j === 6;
}

// ---------------------------------------------------------------------------
// Déclarer un incident, et le déclarer majeur (sections 17.3 et 17.6)
// ---------------------------------------------------------------------------

export type Priorite = 'P1' | 'P2' | 'P3' | 'P4';

export interface Situation {
  /** Le symptôme est-il réel et persistant ? */
  symptome: 'oui' | 'non' | 'doute';
  serviceCritique: boolean;
  /** Part des utilisateurs du service touchés (0,6 pour 60 %). */
  partUtilisateurs: number;
  siteEntier: boolean;
  donnees: boolean;
  securite: boolean;
  priorite: Priorite;
  /** Temps écoulé depuis le début de l'incident, en minutes. */
  dureeMin: number;
  /** L'équipe a-t-elle une piste sérieuse ? */
  piste: boolean;
  publicVisible: boolean;
  /** Doute sur l'un des critères d'incident majeur. */
  douteCritere: boolean;
}

export interface Decision {
  niveau: 'fausse-alerte' | 'incident' | 'majeur';
  criteres: string[];
  escalades: string[];
}

/** Seuils d'exemple du chapitre (à écrire à l'avance dans chaque organisation). */
export const SEUILS = {
  partUtilisateurs: 0.5,
  dureeP2Min: 120,
  p1SansPisteMin: 30,
  p1NonRetabliMin: 120,
} as const;

/** Applique les critères d'incident majeur et les délais d'escalade d'exemple du chapitre. */
export function decider(s: Situation): Decision {
  if (s.symptome === 'non') return { niveau: 'fausse-alerte', criteres: [], escalades: [] };
  const criteres: string[] = [];
  if (s.serviceCritique) criteres.push('Service critique indisponible ou inutilisable');
  if (s.partUtilisateurs > SEUILS.partUtilisateurs) criteres.push('Plus de la moitié des utilisateurs du service touchés');
  if (s.siteEntier) criteres.push('Un site entier touché');
  if (s.donnees) criteres.push('Perte, corruption ou exposition de données');
  if (s.securite) criteres.push('Compromission avérée ou fortement suspectée');
  if (s.priorite === 'P2' && s.dureeMin >= SEUILS.dureeP2Min) criteres.push('Incident P2 non rétabli après 2 h');
  if (s.publicVisible) criteres.push('Incident visible publiquement');
  if (s.douteCritere && criteres.length === 0) criteres.push('Doute sur un critère : dans le doute, on déclare');

  const escalades: string[] = [];
  if (s.priorite === 'P1' && !s.piste && s.dureeMin >= SEUILS.p1SansPisteMin)
    escalades.push('Escalade fonctionnelle : P1 sans piste après 30 min, on appelle le niveau suivant');
  if (s.priorite === 'P1' && s.dureeMin >= SEUILS.p1NonRetabliMin)
    escalades.push('Escalade hiérarchique et expert supplémentaire : P1 non rétabli après 2 h');
  if (s.securite) escalades.push('Prévenir le responsable de la sécurité (et le délégué à la protection des données, DPO, si des données personnelles sont en jeu)');
  if (s.donnees && !s.securite) escalades.push('Prévenir le délégué à la protection des données (DPO) : la question de la notification RGPD se pose');

  return { niveau: criteres.length > 0 ? 'majeur' : 'incident', criteres, escalades };
}

// ---------------------------------------------------------------------------
// Astreinte (section 17.7)
// ---------------------------------------------------------------------------

/** Semaines d'astreinte par personne et par an, rotation d'une semaine sur n. */
export function semainesAstreinteParAn(personnes: number): number {
  return 52 / personnes;
}

/**
 * Minute de prise en charge avec escalade automatique : chaque niveau dispose de `delai`
 * minutes pour acquitter ; le niveau `rang` (0 = primaire, 1 = secondaire…) acquitte
 * `reaction` minutes après avoir été appelé.
 */
export function priseEnChargeAvecEscalade(delai: number, rang: number, reaction: number): number {
  return rang * delai + reaction;
}

/** Indisponibilité maximale (minutes) permise par un objectif sur `jours` jours. */
export function indisponibiliteMaxMin(objectif: number, jours: number): number {
  return (1 - objectif) * jours * 24 * 60;
}

// ---------------------------------------------------------------------------
// Indicateurs MTTD, MTTA, MTTR (section 17.9)
// ---------------------------------------------------------------------------

export interface IncidentMesure {
  id: string;
  impact: number;
  detection: number;
  priseEnCharge: number;
  /** null : incident encore ouvert (service non rétabli). */
  retablissement: number | null;
}

export interface ErreurLecture {
  ligne: number;
  message: string;
}

/**
 * Lit un journal d'incidents, une ligne par incident, champs séparés par « ; » :
 * identifiant ; début de l'impact ; détection ; prise en charge ; rétablissement.
 * Un champ d'heure seule (« 09:25 ») reprend la date du champ précédent. Rétablissement vide
 * ou « - » : incident ouvert. Les lignes vides et celles qui commencent par # sont ignorées.
 */
export function lireJournal(texte: string): { incidents: IncidentMesure[]; erreurs: ErreurLecture[] } {
  const incidents: IncidentMesure[] = [];
  const erreurs: ErreurLecture[] = [];
  texte.split('\n').forEach((brut, i) => {
    const ligne = brut.trim();
    if (ligne === '' || ligne.startsWith('#')) return;
    const champs = ligne.split(';').map((c) => c.trim());
    if (champs.length < 4 || champs.length > 5) {
      erreurs.push({ ligne: i + 1, message: 'il faut 5 champs séparés par « ; » (le dernier peut être vide)' });
      return;
    }
    const [id, ...heures] = champs;
    const valeurs: (number | null)[] = [];
    let dateCourante = '';
    for (let k = 0; k < 4; k++) {
      const h = heures[k] ?? '';
      if (k === 3 && (h === '' || h === '-')) {
        valeurs.push(null);
        continue;
      }
      let t = lireDateHeure(h);
      if (Number.isNaN(t) && /^\d{1,2}:\d{2}$/.test(h) && dateCourante) t = lireDateHeure(`${dateCourante} ${h}`);
      if (Number.isNaN(t)) {
        erreurs.push({ ligne: i + 1, message: `horodatage illisible : « ${h} » (format AAAA-MM-JJ HH:MM)` });
        return;
      }
      dateCourante = versChampDateHeure(t).slice(0, 10);
      valeurs.push(t);
    }
    const [impact, detection, priseEnCharge, retablissement] = valeurs as [number, number, number, number | null];
    if (detection < impact || priseEnCharge < detection || (retablissement !== null && retablissement < impact)) {
      erreurs.push({ ligne: i + 1, message: 'horodatages dans le désordre (impact ≤ détection ≤ prise en charge, rétablissement après l’impact)' });
      return;
    }
    incidents.push({ id, impact, detection, priseEnCharge, retablissement });
  });
  return { incidents, erreurs };
}

export function moyenne(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
}

export function mediane(xs: number[]): number {
  if (!xs.length) return NaN;
  const t = [...xs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}

export interface OptionsIndicateurs {
  /** Point de départ du MTTR : début de l'impact (définition du cours) ou détection (ouverture du ticket). */
  depart: 'impact' | 'detection';
  /** Incidents encore ouverts : ignorés, ou comptés jusqu'à `finPeriode`. */
  ouverts: 'exclure' | 'jusqua-fin';
  finPeriode?: number;
}

export interface Indicateurs {
  n: number;
  ouverts: number;
  mttd: number;
  mtta: number;
  mttr: number;
  medianeMttr: number;
  pireMttr: number;
  /** Incident qui pèse le plus sur le MTTD, et sa durée de détection. */
  pireDetection: { id: string; minutes: number } | null;
  pirePriseEnCharge: { id: string; minutes: number } | null;
  /** Durées de rétablissement retenues, dans l'ordre du journal. */
  durees: { id: string; minutes: number; ouvert: boolean }[];
}

/** MTTD, MTTA et MTTR d'un journal, selon la définition choisie. */
export function indicateurs(incidents: IncidentMesure[], o: OptionsIndicateurs): Indicateurs {
  const ouverts = incidents.filter((i) => i.retablissement === null);
  const retenus = o.ouverts === 'exclure' ? incidents.filter((i) => i.retablissement !== null) : incidents;
  const fin = (i: IncidentMesure) => i.retablissement ?? o.finPeriode ?? NaN;
  const durees = retenus.map((i) => ({
    id: i.id,
    minutes: minutesEntre(o.depart === 'impact' ? i.impact : i.detection, fin(i)),
    ouvert: i.retablissement === null,
  }));
  const detections = incidents.map((i) => ({ id: i.id, minutes: minutesEntre(i.impact, i.detection) }));
  const prises = incidents.map((i) => ({ id: i.id, minutes: minutesEntre(i.detection, i.priseEnCharge) }));
  const pire = (xs: { id: string; minutes: number }[]) =>
    xs.length ? xs.reduce((a, b) => (b.minutes > a.minutes ? b : a)) : null;
  const m = durees.map((d) => d.minutes);
  return {
    n: retenus.length,
    ouverts: ouverts.length,
    mttd: moyenne(detections.map((d) => d.minutes)),
    mtta: moyenne(prises.map((d) => d.minutes)),
    mttr: moyenne(m),
    medianeMttr: mediane(m),
    pireMttr: m.length ? Math.max(...m) : NaN,
    pireDetection: pire(detections),
    pirePriseEnCharge: pire(prises),
    durees,
  };
}

/** Journal fictif de mars 2026 (section 17.9). */
export const JOURNAL_MARS = `# identifiant ; début de l'impact ; détection ; prise en charge ; rétablissement
INC-101 ; 2026-03-02 09:10 ; 09:25 ; 09:29 ; 10:05
INC-102 ; 2026-03-09 14:00 ; 14:02 ; 14:05 ; 14:20
INC-103 ; 2026-03-14 03:12 ; 03:14 ; 03:31 ; 04:40
INC-104 ; 2026-03-19 11:00 ; 11:40 ; 11:45 ; 12:10
INC-105 ; 2026-03-27 16:30 ; 16:31 ; 16:33 ; 16:38`;

/** Le même mois, avec un sixième incident encore ouvert le 31 mars au soir. */
export const JOURNAL_MARS_OUVERT = `${JOURNAL_MARS}
INC-106 ; 2026-03-31 08:00 ; 2026-03-31 09:30 ; 09:50 ; -`;

/** Fin de la période de mesure du second journal. */
export const FIN_MARS = Date.UTC(2026, 2, 31, 23, 59);

/**
 * Exercice 17.2 : durée moyenne minimale subie par incident, quand la durée mesurée par l'outil
 * (depuis l'ouverture du ticket) omet le délai de signalement d'une part des incidents.
 * Minimale : on ignore le délai de détection des incidents vus par la supervision, et le
 * délai entre signalement et ouverture du ticket.
 */
export function dureeSubieMinimale(dureeOutilMin: number, partSignaleeUtilisateurs: number, delaiSignalementMin: number): number {
  return dureeOutilMin + partSignaleeUtilisateurs * delaiSignalementMin;
}
