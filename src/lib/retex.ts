// Calculs du chapitre 20 : retours d'expérience (partie V du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/retex.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions :
// - un instant est un nombre de millisecondes depuis l'époque Unix (UTC), comme Date.getTime() ;
// - les durées sont en minutes ;
// - les dates sont écrites AAAA-MM-JJ, les heures HH:MM ou HH:MM:SS.

const MINUTE = 60_000;

// ---------------------------------------------------------------------------
// Fuseaux horaires : UTC et heure de Paris (section 20.3)
// ---------------------------------------------------------------------------

/** Jour du mois du dernier dimanche du mois `mois` (1 à 12) de l'année `annee`. */
export function dernierDimanche(annee: number, mois: number): number {
  const dernierJour = new Date(Date.UTC(annee, mois, 0)); // jour 0 du mois suivant
  return dernierJour.getUTCDate() - dernierJour.getUTCDay();
}

/**
 * Début et fin de l'heure d'été dans l'Union européenne (directive 2000/84/CE) : du dernier
 * dimanche de mars à 01:00 UTC au dernier dimanche d'octobre à 01:00 UTC.
 */
export function periodeHeureEte(annee: number): { debut: number; fin: number } {
  return {
    debut: Date.UTC(annee, 2, dernierDimanche(annee, 3), 1),
    fin: Date.UTC(annee, 9, dernierDimanche(annee, 10), 1),
  };
}

/** Décalage de l'heure de Paris sur UTC à un instant donné, en minutes : 60 (hiver) ou 120 (été). */
export function decalageParis(instant: number): number {
  const { debut, fin } = periodeHeureEte(new Date(instant).getUTCFullYear());
  return instant >= debut && instant < fin ? 120 : 60;
}

export type Conversion =
  | { ok: true; instant: number; decalage: number }
  | { ok: false; raison: 'inexistante' | 'ambigue' | 'illisible'; candidats: number[] };

function lireDateHeure(date: string, heure: string): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const h = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(heure.trim());
  if (!d || !h) return null;
  const [an, mo, jo] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hh, mi, ss] = [Number(h[1]), Number(h[2]), Number(h[3] ?? 0)];
  if (mo < 1 || mo > 12 || jo < 1 || jo > 31 || hh > 23 || mi > 59 || ss > 59) return null;
  const t = Date.UTC(an, mo - 1, jo, hh, mi, ss);
  return new Date(t).getUTCDate() === jo ? t : null;
}

/**
 * Convertit une heure lue sur une horloge de Paris en instant UTC. Pendant le passage à l'heure
 * d'été, les heures de 02:00 à 02:59 n'existent pas ; pendant le retour à l'heure d'hiver, celles
 * de 02:00 à 02:59 existent deux fois : il faut alors le décalage explicite pour trancher.
 */
export function parisVersUtc(date: string, heure: string): Conversion {
  const murale = lireDateHeure(date, heure);
  if (murale === null) return { ok: false, raison: 'illisible', candidats: [] };
  const candidats = [60, 120]
    .map((dec) => murale - dec * MINUTE)
    .filter((t) => decalageParis(t) * MINUTE === murale - t)
    .sort((a, b) => a - b);
  if (candidats.length === 1) return { ok: true, instant: candidats[0], decalage: decalageParis(candidats[0]) };
  return { ok: false, raison: candidats.length === 0 ? 'inexistante' : 'ambigue', candidats };
}

export type Fuseau = 'UTC' | 'Europe/Paris';

/**
 * Lit un horodatage. Un décalage explicite (« Z », « +01:00 ») l'emporte sur le fuseau de la
 * source ; sinon l'heure est interprétée dans le fuseau déclaré de la source.
 */
export function lireHorodatage(texte: string, fuseau: Fuseau): Conversion {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}:\d{2}(?::\d{2})?)(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(texte.trim());
  if (!m) return { ok: false, raison: 'illisible', candidats: [] };
  const [, date, heure, zone] = m;
  const murale = lireDateHeure(date, heure);
  if (murale === null) return { ok: false, raison: 'illisible', candidats: [] };
  if (zone) {
    const dec = zone === 'Z' ? 0 : (zone[0] === '-' ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(-2)));
    return { ok: true, instant: murale - dec * MINUTE, decalage: dec };
  }
  if (fuseau === 'UTC') return { ok: true, instant: murale, decalage: 0 };
  return parisVersUtc(date, heure);
}

/** Heure murale écrite dans un horodatage, sans tenir compte d'aucun fuseau (lecture « naïve »). */
export function lectureNaive(texte: string): number | null {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}:\d{2}(?::\d{2})?)/.exec(texte.trim());
  return m ? lireDateHeure(m[1], m[2]) : null;
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

/** « 10:30 » : heure UTC d'un instant. */
export function heureUtc(instant: number): string {
  const d = new Date(instant);
  return `${deuxChiffres(d.getUTCHours())}:${deuxChiffres(d.getUTCMinutes())}`;
}

/** « 11:30 » : heure de Paris d'un instant. */
export function heureParis(instant: number): string {
  return heureUtc(instant + decalageParis(instant) * MINUTE);
}

/** « UTC+1 » ou « UTC+2 » : décalage de Paris à cet instant. */
export function libelleDecalageParis(instant: number): string {
  return `UTC+${decalageParis(instant) / 60}`;
}

// ---------------------------------------------------------------------------
// Reconstruire une chronologie à partir de plusieurs sources
// ---------------------------------------------------------------------------

/** Jalons qui servent au calcul des durées clés (chapitre 17 pour les définitions). */
export type Jalon = 'changement' | 'debut' | 'signalement' | 'detection' | 'priseEnCharge' | 'attenuation' | 'retablissement';

export const LIBELLES_JALONS: Record<Jalon, string> = {
  changement: 'Changement suspect',
  debut: 'Début de l’impact',
  signalement: 'Premier signalement',
  detection: 'Détection par la supervision',
  priseEnCharge: 'Prise en charge',
  attenuation: 'Première atténuation',
  retablissement: 'Rétablissement',
};

export interface EvenementSource {
  horodatage: string;
  texte: string;
  /** Ce que faisait le système, ou ce que les personnes savaient et faisaient. */
  cote: 'systeme' | 'equipe';
  jalon?: Jalon;
}

export interface Source {
  nom: string;
  fuseau: Fuseau;
  evenements: EvenementSource[];
}

export interface EvenementFusionne extends EvenementSource {
  source: string;
  /** Instant retenu pour le tri ; null si l'horodatage est inexistant, ambigu ou illisible. */
  instant: number | null;
  probleme?: string;
}

/**
 * Fusionne les sources et trie les événements. En mode « utc », chaque horodatage est converti
 * selon son fuseau ; en mode « naif », on trie sur l'heure écrite, comme si toutes les sources
 * partageaient la même horloge : c'est l'erreur à éviter.
 */
export function fusionner(sources: Source[], mode: 'utc' | 'naif'): EvenementFusionne[] {
  const tous: EvenementFusionne[] = [];
  for (const s of sources) {
    for (const e of s.evenements) {
      if (mode === 'naif') {
        tous.push({ ...e, source: s.nom, instant: lectureNaive(e.horodatage) });
        continue;
      }
      const c = lireHorodatage(e.horodatage, s.fuseau);
      if (c.ok) tous.push({ ...e, source: s.nom, instant: c.instant });
      else
        tous.push({
          ...e,
          source: s.nom,
          instant: null,
          probleme:
            c.raison === 'inexistante'
              ? 'heure inexistante à Paris ce jour-là (passage à l’heure d’été) : à vérifier dans une autre source'
              : c.raison === 'ambigue'
                ? 'heure ambiguë (retour à l’heure d’hiver) : préciser le décalage'
                : 'horodatage illisible',
        });
    }
  }
  return tous.sort((a, b) => (a.instant ?? Infinity) - (b.instant ?? Infinity));
}

export interface DureesCles {
  /** Début de l'impact → détection. */
  detection: number | null;
  /** Début de l'impact → premier signalement, quelle qu'en soit l'origine. */
  premierSignal: number | null;
  /** Détection → prise en charge. */
  priseEnCharge: number | null;
  /** Début de l'impact → première atténuation. */
  attenuation: number | null;
  /** Début de l'impact → rétablissement : la durée de l'incident. */
  retablissement: number | null;
  /** Changement suspect → début de l'impact. */
  changementAvantImpact: number | null;
}

/** Durées clés, en minutes, d'après le premier événement de chaque jalon. */
export function dureesCles(evenements: EvenementFusionne[]): DureesCles {
  const t = (j: Jalon) => evenements.find((e) => e.jalon === j && e.instant !== null)?.instant ?? null;
  const ecart = (a: number | null, b: number | null) => (a === null || b === null ? null : (b - a) / MINUTE);
  const debut = t('debut');
  const signaux = [t('signalement'), t('detection')].filter((x): x is number => x !== null);
  return {
    detection: ecart(debut, t('detection')),
    premierSignal: ecart(debut, signaux.length ? Math.min(...signaux) : null),
    priseEnCharge: ecart(t('detection'), t('priseEnCharge')),
    attenuation: ecart(debut, t('attenuation')),
    retablissement: ecart(debut, t('retablissement')),
    changementAvantImpact: ecart(t('changement'), debut),
  };
}

/** Incident fil rouge INC-2026-02-16-001 : heures du livre, à Paris (UTC+1 en février). */
export const SOURCES_FIL_ROUGE: Source[] = [
  {
    nom: 'Outil de déploiement (CI)',
    fuseau: 'UTC',
    evenements: [{ horodatage: '2026-02-16T07:40:00Z', texte: 'Version 2.3.1 déployée sur les 4 serveurs, tests de fumée OK', cote: 'systeme', jalon: 'changement' }],
  },
  {
    nom: 'Répartiteur de charge',
    fuseau: 'UTC',
    evenements: [
      { horodatage: '2026-02-16T09:30:00Z', texte: 'Premières réponses 502 (processus arrêtés faute de mémoire)', cote: 'systeme', jalon: 'debut' },
      { horodatage: '2026-02-16T09:50:00Z', texte: 'Réponses 200 après le redémarrage des serveurs', cote: 'systeme', jalon: 'attenuation' },
      { horodatage: '2026-02-16T09:55:12Z', texte: 'Nouvelles réponses 502', cote: 'systeme' },
    ],
  },
  {
    nom: 'Supervision',
    fuseau: 'UTC',
    evenements: [
      { horodatage: '2026-02-16T09:36:00Z', texte: 'Alerte : la sonde HTTP externe échoue', cote: 'systeme', jalon: 'detection' },
      { horodatage: '2026-02-16T10:45:00Z', texte: 'Sondes au vert, version 2.3.0 en place', cote: 'systeme' },
    ],
  },
  {
    nom: 'Messagerie du support',
    fuseau: 'Europe/Paris',
    evenements: [{ horodatage: '2026-02-16 10:32', texte: 'Courriel d’un utilisateur : « le portail ne répond plus »', cote: 'equipe', jalon: 'signalement' }],
  },
  {
    nom: 'Canal de l’incident',
    fuseau: 'Europe/Paris',
    evenements: [
      { horodatage: '2026-02-16 10:38', texte: 'L’astreinte prend en charge', cote: 'equipe', jalon: 'priseEnCharge' },
      { horodatage: '2026-02-16 10:40', texte: 'Incident majeur déclaré, P1', cote: 'equipe' },
      { horodatage: '2026-02-16 10:50', texte: 'Redémarrage des serveurs : hypothèse d’une saturation ponctuelle', cote: 'equipe' },
      { horodatage: '2026-02-16 11:00', texte: 'Escalade vers le développement et la DBA', cote: 'equipe' },
      { horodatage: '2026-02-16 11:15', texte: 'La DBA signale des centaines de connexions inactives : lien avec la 2.3.1', cote: 'equipe' },
      { horodatage: '2026-02-16 11:20', texte: 'Décision de retour arrière', cote: 'equipe' },
      { horodatage: '2026-02-16 11:45', texte: 'Rétablissement confirmé par les sondes', cote: 'equipe', jalon: 'retablissement' },
    ],
  },
];

/** Nuit du passage à l'heure d'été (dimanche 29 mars 2026) : un disque plein sur le serveur de base. */
export const SOURCES_HEURE_ETE: Source[] = [
  {
    nom: 'Journal du serveur de base',
    fuseau: 'UTC',
    evenements: [
      { horodatage: '2026-03-29T00:50:00Z', texte: 'Disque des journaux de transactions plein : la base refuse les écritures', cote: 'systeme', jalon: 'debut' },
      { horodatage: '2026-03-29T01:38:00Z', texte: 'La base accepte de nouveau les écritures', cote: 'systeme', jalon: 'attenuation' },
    ],
  },
  {
    nom: 'Supervision',
    fuseau: 'UTC',
    evenements: [
      { horodatage: '2026-03-29T00:58:00Z', texte: 'Alerte : taux d’erreur des commandes > 5 %', cote: 'systeme', jalon: 'detection' },
      { horodatage: '2026-03-29T01:40:00Z', texte: 'Taux d’erreur revenu sous 0,1 %, alerte résolue', cote: 'systeme', jalon: 'retablissement' },
    ],
  },
  {
    nom: 'Outil d’astreinte',
    fuseau: 'Europe/Paris',
    evenements: [{ horodatage: '2026-03-29 03:10', texte: 'L’astreinte acquitte l’alerte (troisième appel)', cote: 'equipe', jalon: 'priseEnCharge' }],
  },
  {
    nom: 'Notes de l’astreinte (écrites le matin)',
    fuseau: 'Europe/Paris',
    evenements: [
      { horodatage: '2026-03-29 02:30', texte: '« Vers 2 h 30, premier essai de redémarrage de la base »', cote: 'equipe' },
      { horodatage: '2026-03-29 03:25', texte: 'Archives de journaux déplacées : 40 Go libérés', cote: 'equipe' },
    ],
  },
];

export const SCENARIOS_CHRONOLOGIE = [
  { cle: 'fil-rouge', libelle: 'Fil rouge : lundi 16 février 2026', sources: SOURCES_FIL_ROUGE },
  { cle: 'heure-ete', libelle: 'Nuit du passage à l’heure d’été (29 mars 2026)', sources: SOURCES_HEURE_ETE },
] as const;

// ---------------------------------------------------------------------------
// Chiffres du REX fil rouge et de l'exercice (sections 20.4 à 20.9)
// ---------------------------------------------------------------------------

/** Budget d'erreur d'une fenêtre, en minutes : (1 − objectif) × durée de la fenêtre. */
export function budgetErreurMinutes(objectif: number, jours: number): number {
  return (1 - objectif) * jours * 24 * 60;
}

/** Part du budget consommée par une indisponibilité totale de `minutes`, en %. */
export function partBudget(minutes: number, objectif: number, jours: number): number {
  return (minutes / budgetErreurMinutes(objectif, jours)) * 100;
}

/** Minutes entre deux heures « HH:MM » du même jour. */
export function ecartHeures(debut: string, fin: string): number {
  const m = (h: string) => {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm;
  };
  return m(fin) - m(debut);
}

/**
 * Durée d'un test d'endurance nécessaire pour atteindre la saturation, si la fuite progresse en
 * proportion de la charge : temps de saturation en production ÷ part de la charge réelle.
 * Approximation : une fuite liée aux requêtes croît avec leur nombre.
 */
export function dureeSaturationEssai(minutesEnProduction: number, partDeLaCharge: number): number {
  return minutesEnProduction / partDeLaCharge;
}

/** Agenda type de la réunion de REX (section 20.5), en minutes. */
export const AGENDA_REX: { section: string; sujet: string; minutes: number }[] = [
  { section: 'Introduction', sujet: 'Objectif et règles', minutes: 5 },
  { section: 'Faits', sujet: 'Relecture de la chronologie', minutes: 20 },
  { section: 'Faits', sujet: 'Questions de clarification', minutes: 10 },
  { section: 'Analyse', sujet: 'Facteurs contributifs', minutes: 20 },
  { section: 'Analyse', sujet: 'Ce qui a bien fonctionné', minutes: 5 },
  { section: 'Actions', sujet: 'Propositions d’actions', minutes: 15 },
  { section: 'Actions', sujet: 'Choix, responsables, échéances', minutes: 10 },
  { section: 'Clôture', sujet: 'Synthèse et suite', minutes: 5 },
];

// ---------------------------------------------------------------------------
// Blâme ou facteur contributif ? (section 20.1)
// ---------------------------------------------------------------------------

export interface Formulation {
  texte: string;
  blame: boolean;
  pourquoi: string;
  /** Reformulation sans reproche, pour les phrases qui désignent un coupable. */
  reformulation?: string;
}

export const FORMULATIONS: Formulation[] = [
  {
    texte: 'Jean a redémarré le mauvais serveur.',
    blame: true,
    pourquoi: 'Un nom et une faute : la phrase clôt l’analyse au lieu de l’ouvrir.',
    reformulation:
      'La procédure désigne les serveurs par leur adresse IP ; les deux adresses ne diffèrent que d’un chiffre et la commande ne demande aucune confirmation.',
  },
  {
    texte: 'Les tests d’endurance durent 1 h à environ un quart de la charge réelle ; la fuite y aurait mis plus de 7 h à saturer la mémoire.',
    blame: false,
    pourquoi: 'Une barrière décrite avec son trou, chiffré : on sait quoi changer (durée et charge du test).',
  },
  {
    texte: 'L’astreinte aurait dû penser au déploiement du matin.',
    blame: true,
    pourquoi: 'Biais du recul : « aurait dû » juge une décision avec des informations que la personne n’avait pas.',
    reformulation: 'Le tableau de bord d’astreinte n’affiche pas les déploiements récents ; l’information n’était visible que dans l’outil de CI.',
  },
  {
    texte: 'La commande de retrait de capacité accepte n’importe quel nombre de serveurs, sans confirmation ni minimum.',
    blame: false,
    pourquoi: 'Un outil sans garde-fou : c’est un levier d’action fort (limite, confirmation).',
  },
  {
    texte: 'Cause racine : erreur humaine, manque de rigueur de l’opérateur.',
    blame: true,
    pourquoi: '« Erreur humaine » est le point de départ de l’analyse, pas sa conclusion.',
    reformulation: 'Pourquoi cette erreur était-elle facile à commettre et difficile à détecter ? Charge, interface, procédure, absence de relecture…',
  },
  {
    texte: 'Le premier signalement d’un client est resté 7 min dans la file du support : aucune règle ne fait remonter à l’astreinte des signalements similaires.',
    blame: false,
    pourquoi: 'Le délai est un fait, et la cause est une absence de lien entre deux équipes, pas la lenteur d’une personne.',
  },
  {
    texte: 'Le développeur n’a pas fait attention à la libération des connexions.',
    blame: true,
    pourquoi: 'Une personne et un manque d’attention : l’action qui en découle (« faire attention ») est la plus faible qui soit.',
    reformulation: 'La revue de code ne comporte aucun point de contrôle sur la libération des ressources, et aucun test ne mesure le nombre de connexions ouvertes.',
  },
  {
    texte: 'Si l’astreinte avait été plus attentive, l’incident aurait duré 30 min de moins.',
    blame: true,
    pourquoi: 'Raisonnement contrefactuel centré sur une personne : il ne dit rien de ce qui a rendu la situation difficile à lire.',
    reformulation: 'Entre 10:50 et 11:15, les signaux visibles (mémoire saturée) orientaient vers une saturation ponctuelle ; le lien avec la version 2.3.1 n’apparaissait que dans les connexions à la base.',
  },
];

/** Nombre de réponses justes (`reponses[i]` vaut true si la phrase i est jugée « blâme »). */
export function corrigerFormulations(reponses: (boolean | null)[], formulations = FORMULATIONS): number {
  return formulations.filter((f, i) => reponses[i] === f.blame).length;
}

// ---------------------------------------------------------------------------
// Évaluer une action corrective (section 20.7)
// ---------------------------------------------------------------------------

export type TypeAction = 'supprimer' | 'gardeFou' | 'detecter' | 'limiter' | 'procedure' | 'sensibiliser';

export const TYPES_ACTION: Record<TypeAction, { libelle: string; efficacite: string; rang: number }> = {
  supprimer: { libelle: 'Supprimer le risque', efficacite: 'forte', rang: 1 },
  gardeFou: { libelle: 'Automatiser ou ajouter un garde-fou technique', efficacite: 'forte', rang: 2 },
  detecter: { libelle: 'Détecter plus tôt', efficacite: 'moyenne à forte', rang: 3 },
  limiter: { libelle: 'Limiter l’impact', efficacite: 'moyenne à forte', rang: 4 },
  procedure: { libelle: 'Modifier une procédure', efficacite: 'moyenne', rang: 5 },
  sensibiliser: { libelle: 'Former, sensibiliser, « faire attention »', efficacite: 'faible, seule', rang: 6 },
};

export interface ActionCorrective {
  libelle: string;
  type: TypeAction;
  responsable: string;
  /** AAAA-MM-JJ, ou chaîne vide. */
  echeance: string;
  verification: string;
}

export type Niveau = 'ok' | 'attention' | 'ko';

export interface Critere {
  cle: 'precise' | 'responsable' | 'echeance' | 'type' | 'verifiable';
  libelle: string;
  niveau: Niveau;
  message: string;
}

const sansAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/’/g, "'");

/** Termes vagues : forme sans accents recherchée, forme affichée. */
const VAGUES: [string, string][] = [
  ['ameliorer', 'améliorer'],
  ['renforcer', 'renforcer'],
  ['optimiser', 'optimiser'],
  ['sensibiliser', 'sensibiliser'],
  ['faire attention', 'faire attention'],
  ['vigilan', 'vigilance'],
  ['rappeler', 'rappeler'],
  ['mieux', 'mieux'],
  ['revoir', 'revoir'],
  ['veiller', 'veiller'],
  ['eviter', 'éviter'],
];
const COLLECTIFS = /^(l'|les )?(equipes?|tous|tout le monde|nous|on|direction|exploitation|developpement|support|a definir|a voir|\?+)(\s|$)/;
const EFFICACITE = /test|exercice|simul|mesur|observ|rejou|bloqu|detect|stable|moins de|aucun|ne s'est pas reproduit|\d/;

/** Nombre de jours entre deux dates AAAA-MM-JJ (positif si `b` est après `a`). */
export function joursEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

/** Jour de la semaine d'une date AAAA-MM-JJ (« lundi »…). */
export function jourSemaine(date: string): string {
  return JOURS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

/** Évalue une action selon les quatre qualités de la section 20.7, plus son type. */
export function evaluerAction(a: ActionCorrective, dateRex: string): Critere[] {
  const libelle = sansAccents(a.libelle.trim());
  const trouves = VAGUES.filter(([v]) => libelle.includes(v)).sort((x, y) => libelle.indexOf(x[0]) - libelle.indexOf(y[0]));
  const vague = trouves.length ? trouves[0][1] : undefined;
  const chiffre = /\d/.test(libelle);
  const precise: Critere =
    libelle.length < 15
      ? { cle: 'precise', libelle: 'Précise', niveau: 'ko', message: 'Trop courte pour dire ce qui sera fait concrètement.' }
      : vague && !chiffre
        ? {
            cle: 'precise',
            libelle: 'Précise',
            niveau: 'ko',
            message: `« ${vague}… » ne dit ni quoi, ni combien : écrivez le changement attendu (seuil, outil, étape, durée).`,
          }
        : { cle: 'precise', libelle: 'Précise', niveau: 'ok', message: 'On sait ce qui sera changé.' };

  const resp = sansAccents(a.responsable.trim());
  const responsable: Critere =
    resp === ''
      ? { cle: 'responsable', libelle: 'Portée par une personne', niveau: 'ko', message: 'Aucun responsable : personne ne la fera.' }
      : COLLECTIFS.test(resp)
        ? {
            cle: 'responsable',
            libelle: 'Portée par une personne',
            niveau: 'ko',
            message: 'Un collectif ne porte pas une action : nommez une personne ou un rôle unique (« responsable QA »).',
          }
        : / et |,|\//.test(resp)
          ? { cle: 'responsable', libelle: 'Portée par une personne', niveau: 'attention', message: 'Plusieurs responsables : chacun attendra l’autre. Gardez-en un seul, les autres contribuent.' }
          : { cle: 'responsable', libelle: 'Portée par une personne', niveau: 'ok', message: 'Un responsable identifié.' };

  let echeance: Critere;
  if (lireDateHeure(a.echeance, '00:00') === null) {
    echeance = { cle: 'echeance', libelle: 'Datée', niveau: 'ko', message: 'Sans échéance, l’action restera « en cours » indéfiniment.' };
  } else {
    const delai = joursEntre(dateRex, a.echeance);
    const jour = jourSemaine(a.echeance);
    if (delai <= 0) echeance = { cle: 'echeance', libelle: 'Datée', niveau: 'ko', message: 'L’échéance est antérieure ou égale à la date du REX.' };
    else if (delai > 90)
      echeance = {
        cle: 'echeance',
        libelle: 'Datée',
        niveau: 'attention',
        message: `Échéance à ${delai} jours : au-delà de trois mois, l’action relève du plan de charge ou du budget, avec un arbitrage explicite.`,
      };
    else if (jour === 'samedi' || jour === 'dimanche')
      echeance = { cle: 'echeance', libelle: 'Datée', niveau: 'attention', message: `L’échéance tombe un ${jour} : choisissez un jour ouvré.` };
    else echeance = { cle: 'echeance', libelle: 'Datée', niveau: 'ok', message: `Échéance le ${jour}, ${delai} jours après le REX.` };
  }

  const t = TYPES_ACTION[a.type];
  const type: Critere =
    a.type === 'sensibiliser'
      ? { cle: 'type', libelle: 'Type', niveau: 'attention', message: 'Efficacité faible si elle est seule : elle ne change pas les conditions qui ont produit l’erreur. Accompagnez-la d’une action technique.' }
      : { cle: 'type', libelle: 'Type', niveau: 'ok', message: `${t.libelle} : efficacité ${t.efficacite}.` };

  const verif = sansAccents(a.verification.trim());
  const verifiable: Critere =
    verif === ''
      ? { cle: 'verifiable', libelle: 'Vérifiable', niveau: 'ko', message: 'Aucun critère : à l’échéance, on ne saura pas dire si elle a servi.' }
      : EFFICACITE.test(verif)
        ? { cle: 'verifiable', libelle: 'Vérifiable', niveau: 'ok', message: 'Le critère vérifie l’effet, pas seulement que c’est fait.' }
        : {
            cle: 'verifiable',
            libelle: 'Vérifiable',
            niveau: 'attention',
            message: 'Le critère dit que c’est fait, pas que cela marche : prévoyez un test (panne simulée, exercice) ou une observation chiffrée.',
          };

  return [precise, responsable, echeance, type, verifiable];
}

// ---------------------------------------------------------------------------
// Suivi des actions de REX (section 20.7)
// ---------------------------------------------------------------------------

export type Statut = 'a-faire' | 'en-cours' | 'faite';

export interface ActionSuivie {
  reference: string;
  libelle: string;
  responsable: string;
  echeance: string;
  statut: Statut;
  efficaciteVerifiee: boolean;
}

/** Actions des REX 12 (incident fil rouge, réunion du 18/02/2026) et 14, au 16 mars 2026. */
export const ACTIONS_SUIVIES: ActionSuivie[] = [
  { reference: 'REX-12-A1', libelle: 'Corriger la fuite (version 2.3.2)', responsable: 'Responsable du développement', echeance: '2026-02-19', statut: 'faite', efficaciteVerifiee: true },
  { reference: 'REX-12-A2', libelle: 'Alerte sur la croissance de la mémoire', responsable: 'Responsable de l’exploitation', echeance: '2026-02-25', statut: 'faite', efficaciteVerifiee: false },
  { reference: 'REX-12-A3', libelle: 'Test d’endurance de 8 h, bloquant', responsable: 'Responsable QA', echeance: '2026-03-13', statut: 'en-cours', efficaciteVerifiee: false },
  { reference: 'REX-12-A4', libelle: 'Déploiement progressif', responsable: 'Responsable DevOps', echeance: '2026-03-31', statut: 'a-faire', efficaciteVerifiee: false },
  { reference: 'REX-12-A5', libelle: 'Déploiements récents dans le tableau de bord d’astreinte', responsable: 'Responsable de l’exploitation', echeance: '2026-02-27', statut: 'a-faire', efficaciteVerifiee: false },
  { reference: 'REX-14-A1', libelle: 'Second lien vers le site de secours', responsable: 'Responsable réseau', echeance: '2026-03-31', statut: 'a-faire', efficaciteVerifiee: false },
  { reference: 'REX-14-A2', libelle: 'Limite de débit sur l’API publique', responsable: 'Responsable du développement', echeance: '2026-03-06', statut: 'faite', efficaciteVerifiee: true },
];

export interface EtatAction extends ActionSuivie {
  /** Jours de retard (> 0 si non faite et échéance dépassée), sinon 0. */
  retard: number;
  echue: boolean;
}

export interface BilanSuivi {
  actions: EtatAction[];
  faites: number;
  total: number;
  enRetard: EtatAction[];
  faitesNonVerifiees: EtatAction[];
  echues: number;
  /** Faites et vérifiées parmi les actions échues (indicateur de la synthèse), en %. */
  tauxFaitesVerifieesEchues: number | null;
}

/** Bilan du suivi à une date : en retard = non faite et échéance strictement dépassée. */
export function suiviActions(actions: ActionSuivie[], aujourdHui: string): BilanSuivi {
  const etats: EtatAction[] = actions.map((a) => {
    const depasse = joursEntre(a.echeance, aujourdHui);
    return { ...a, echue: depasse > 0, retard: a.statut !== 'faite' && depasse > 0 ? depasse : 0 };
  });
  const echues = etats.filter((a) => a.echue);
  return {
    actions: etats,
    faites: etats.filter((a) => a.statut === 'faite').length,
    total: etats.length,
    enRetard: etats.filter((a) => a.retard > 0),
    faitesNonVerifiees: etats.filter((a) => a.statut === 'faite' && !a.efficaciteVerifiee),
    echues: echues.length,
    tauxFaitesVerifieesEchues: echues.length
      ? (echues.filter((a) => a.statut === 'faite' && a.efficaciteVerifiee).length / echues.length) * 100
      : null,
  };
}

/** Date du REX fil rouge (mercredi 18 février 2026), base des échéances des exemples. */
export const DATE_REX_FIL_ROUGE = '2026-02-18';

/** Exemples chargés dans l'évaluateur d'actions. */
export const EXEMPLES_ACTIONS: { libelle: string; action: ActionCorrective }[] = [
  {
    libelle: 'Action bien formée',
    action: {
      libelle: 'Alerte envoyée à l’astreinte si la mémoire d’un serveur du portail croît de plus de 5 % en 15 min',
      type: 'detecter',
      responsable: 'Responsable de l’exploitation',
      echeance: '2026-02-25',
      verification: 'Fuite simulée en préproduction détectée en moins de 15 min',
    },
  },
  {
    libelle: 'Action vague',
    action: {
      libelle: 'Améliorer la supervision du portail',
      type: 'detecter',
      responsable: 'Exploitation',
      echeance: '2026-03-31',
      verification: 'Alerte créée',
    },
  },
  {
    libelle: 'Rappel à la vigilance',
    action: {
      libelle: 'Rappeler à l’équipe d’être vigilante lors des déploiements',
      type: 'sensibiliser',
      responsable: 'L’équipe',
      echeance: '',
      verification: '',
    },
  },
  {
    libelle: 'Bonne idée, mal cadrée',
    action: {
      libelle: 'Déploiement progressif : 1 serveur, 30 min d’observation, puis les 3 autres',
      type: 'limiter',
      responsable: 'DevOps et QA',
      echeance: '2026-02-28',
      verification: 'Étape présente dans l’outil de déploiement',
    },
  },
];
