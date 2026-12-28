// Calculs et règles du chapitre 19 : communication pendant et après l'incident (partie V du livre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/communication.test.ts (npm test). Toute valeur chiffrée citée dans une page
// doit pouvoir être recalculée ici.
//
// Conventions :
// - une heure de la journée est comptée en minutes depuis minuit (10 h 45 → 645) ;
// - les règles de relecture sont des expressions régulières simples, listées dans REGLES : on
//   doit pouvoir expliquer à un étudiant pourquoi une phrase est signalée, et pourquoi une autre
//   ne l'est pas. Elles repèrent des formulations, elles ne comprennent pas le texte.

// ---------------------------------------------------------------------------
// Heures
// ---------------------------------------------------------------------------

/** Lit « 10:45 », « 10 h 45 », « 10h45 » ou « 15 h » ; NaN si la saisie n'est pas une heure. */
export function lireHeure(saisie: string): number {
  const m = saisie.trim().match(/^([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?$/i);
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2] ?? 0);
}

/** Heure à la française : 645 → « 10 h 45 », 900 → « 15 h ». Les heures au-delà de minuit bouclent. */
export function formatHeure(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mn = m % 60;
  return mn === 0 ? `${h} h` : `${h} h ${String(mn).padStart(2, '0')}`;
}

/** Durée lisible : 75 → « 1 h 15 », 30 → « 30 min », 120 → « 2 h ». */
export function formatDureeMin(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${String(r).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Cadence des mises à jour (section 19.3)
// ---------------------------------------------------------------------------

export type Priorite = 'P1' | 'P2' | 'P3' | 'P4';

export interface Cadence {
  /** Délai maximal du premier message après la déclaration, en minutes ; null : pas de délai fixe. */
  premierMin: number | null;
  /** Intervalle maximal entre deux mises à jour, en minutes ; null : pas de cadence fixe. */
  intervalleMin: number | null;
  premier: string;
  misesAJour: string;
  fin: string;
  /** Rapport écrit après l'incident, en jours ouvrés ; null : pas de rapport systématique. */
  rapportJoursOuvres: number | null;
}

/** Tableau de la section 19.3 : une convention d'équipe, à adapter, pas une norme. */
export const CADENCES: Record<Priorite, Cadence> = {
  P1: {
    premierMin: 15,
    intervalleMin: 30,
    premier: 'Sous 15 min',
    misesAJour: 'Toutes les 30 min',
    fin: 'Au rétablissement, puis rapport écrit sous 5 jours ouvrés',
    rapportJoursOuvres: 5,
  },
  P2: { premierMin: 30, intervalleMin: 60, premier: 'Sous 30 min', misesAJour: 'Toutes les heures', fin: 'Au rétablissement', rapportJoursOuvres: null },
  P3: { premierMin: null, intervalleMin: null, premier: 'À la prise en charge', misesAJour: 'À chaque étape importante', fin: 'À la résolution', rapportJoursOuvres: null },
  P4: { premierMin: null, intervalleMin: null, premier: 'Accusé de réception', misesAJour: '—', fin: 'À la résolution', rapportJoursOuvres: null },
};

export interface Echeance {
  type: 'premier' | 'mise-a-jour' | 'fin';
  /** Heure prévue d'envoi (au plus tard), en minutes depuis minuit. */
  heure: number;
  /** Heure du prochain point annoncée dans ce message ; null pour le message de fin. */
  prochain: number | null;
  /** Intervalle appliqué jusqu'au prochain point. */
  intervalle: number | null;
}

export interface ParametresPlan {
  priorite: Priorite;
  /** Heure de déclaration de l'incident. */
  declaration: number;
  /** Heure d'envoi effective du premier message ; par défaut, la limite (déclaration + délai). */
  premierEnvoi?: number;
  /** Heure du rétablissement (message de fin). */
  retablissement: number;
  /** Phase longue annoncée (restauration, attente de matériel) : à partir de `debut`, points espacés. */
  phaseLongue?: { debut: number; intervalle: number };
}

/**
 * Calendrier des messages d'un incident P1 ou P2 : premier message, puis une mise à jour à chaque
 * heure annoncée (envoi supposé à l'heure dite), jusqu'au message de fin. Chaque message annonce
 * le suivant ; si le rétablissement survient avant l'heure annoncée, le message de fin remplace
 * la mise à jour. Renvoie [] pour P3 et P4, qui n'ont pas de cadence fixe.
 */
export function planifierMessages(p: ParametresPlan): Echeance[] {
  const c = CADENCES[p.priorite];
  if (c.premierMin === null || c.intervalleMin === null) return [];
  const intervalleA = (t: number) => (p.phaseLongue && t >= p.phaseLongue.debut ? p.phaseLongue.intervalle : c.intervalleMin!);
  const premier = Math.min(p.premierEnvoi ?? p.declaration + c.premierMin, p.declaration + c.premierMin);
  const res: Echeance[] = [];
  let t = premier;
  let type: Echeance['type'] = 'premier';
  while (t < p.retablissement && res.length < 200) {
    const i = intervalleA(t);
    res.push({ type, heure: t, prochain: t + i, intervalle: i });
    t += i;
    type = 'mise-a-jour';
  }
  res.push({ type: 'fin', heure: p.retablissement, prochain: null, intervalle: null });
  return res;
}

export interface Envoi {
  /** Heure d'envoi. */
  heure: number;
  /** Heure du prochain point annoncée dans le message ; null si le message n'en annonce pas. */
  prochain: number | null;
  /** Message de fin (rétablissement) : il n'annonce pas de prochain point. */
  fin?: boolean;
  /** L'espacement au-delà de la cadence est annoncé et expliqué dans le message. */
  espacementExplique?: boolean;
}

export interface VerdictEnvoi {
  envoi: Envoi;
  problemes: string[];
}

/**
 * Contrôle d'une suite de messages réellement envoyés au regard de la cadence : premier message
 * dans le délai, chaque message à l'heure annoncée par le précédent, un prochain point annoncé
 * dans chaque message (sauf la fin), un intervalle annoncé conforme ou expliqué.
 */
export function verifierEnvois(priorite: Priorite, declaration: number, envois: Envoi[]): VerdictEnvoi[] {
  const c = CADENCES[priorite];
  return envois.map((e, i) => {
    const problemes: string[] = [];
    if (i === 0 && c.premierMin !== null && e.heure - declaration > c.premierMin) {
      problemes.push(`Premier message ${e.heure - declaration} min après la déclaration : la cadence ${priorite} demande ${c.premierMin} min au plus.`);
    }
    const precedent = envois[i - 1];
    if (precedent && precedent.prochain !== null && e.heure > precedent.prochain) {
      problemes.push(`Envoyé ${e.heure - precedent.prochain} min après l'heure annoncée (${formatHeure(precedent.prochain)}) : le silence au-delà de l'heure dite inquiète.`);
    }
    if (!e.fin) {
      if (e.prochain === null) {
        problemes.push("Aucune heure de prochain point : le lecteur ne sait pas quand revenir et appelle le support.");
      } else if (c.intervalleMin !== null && e.prochain - e.heure > c.intervalleMin && !e.espacementExplique) {
        problemes.push(
          `Prochain point annoncé ${formatDureeMin(e.prochain - e.heure)} plus tard, au-delà des ${c.intervalleMin} min de la cadence ${priorite}, sans explication.`,
        );
      }
    }
    return { envoi: e, problemes };
  });
}

/**
 * Lit une suite d'envois, un par ligne : « 10:45 -> 11:15 » (envoyé à 10 h 45, prochain point
 * annoncé à 11 h 15), « 11:15 -> 13:00 expliqué » (espacement annoncé et justifié), « 11:45 fin »
 * (message de rétablissement), « 11:15 » seul (aucun prochain point). Renvoie les envois lus et
 * les numéros des lignes illisibles.
 */
export function lireEnvois(texte: string): { envois: Envoi[]; illisibles: number[] } {
  const envois: Envoi[] = [];
  const illisibles: number[] = [];
  texte.split('\n').forEach((brut, i) => {
    const ligne = brut.trim();
    if (ligne === '') return;
    const m = ligne.match(/^(\S+(?:\s*h\s*\d{0,2})?)\s*(?:(?:->|→)\s*(\S+(?:\s*h\s*\d{0,2})?))?\s*(fin|expliqué|explique)?$/i);
    const heure = m ? lireHeure(m[1]) : NaN;
    const prochain = m?.[2] ? lireHeure(m[2]) : null;
    if (!m || Number.isNaN(heure) || (prochain !== null && Number.isNaN(prochain))) {
      illisibles.push(i + 1);
      return;
    }
    const mot = m[3]?.toLowerCase();
    envois.push({ heure, prochain, fin: mot === 'fin' || undefined, espacementExplique: mot?.startsWith('expliqu') || undefined });
  });
  return { envois, illisibles };
}

/** Ajoute n jours ouvrés (lundi-vendredi, jours fériés non pris en compte) à une date ISO AAAA-MM-JJ. */
export function ajouterJoursOuvres(dateIso: string, n: number): string {
  const d = new Date(`${dateIso}T12:00:00Z`);
  let reste = n;
  while (reste > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const j = d.getUTCDay();
    if (j !== 0 && j !== 6) reste--;
  }
  return d.toISOString().slice(0, 10);
}

/** Jour de la semaine en français d'une date ISO. */
export function jourSemaine(dateIso: string): string {
  return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][new Date(`${dateIso}T12:00:00Z`).getUTCDay()];
}

/** Fil rouge INC-2026-02-16-001 : déclaré P1 à 10 h 40, messages à 10 h 45 et 11 h 15, rétabli à 11 h 45. */
export const FIL_ROUGE = {
  date: '2026-02-16',
  debutImpact: 10 * 60 + 30,
  declaration: 10 * 60 + 40,
  retablissement: 11 * 60 + 45,
  envois: [
    { heure: 10 * 60 + 45, prochain: 11 * 60 + 15 },
    { heure: 11 * 60 + 15, prochain: 11 * 60 + 45 },
    { heure: 11 * 60 + 45, prochain: null, fin: true },
  ] as Envoi[],
};

// ---------------------------------------------------------------------------
// Relecture d'un message (section 19.4)
// ---------------------------------------------------------------------------

export type TypeMessage = 'debut' | 'mise-a-jour' | 'fin' | 'compte-rendu';

export interface OptionsRelecture {
  /** Type du message ; deviné à partir du texte s'il est absent (voir typeProbable). */
  type?: TypeMessage;
  /** Public réparti sur plusieurs fuseaux horaires : chaque heure doit en préciser un. */
  plusieursFuseaux?: boolean;
}

export interface Constat {
  regle: string;
  titre: string;
  /** « defaut » : à corriger avant envoi ; « conseil » : à vérifier. */
  gravite: 'defaut' | 'conseil';
  /** Passage du texte qui a déclenché la règle, s'il y en a un. */
  extrait?: string;
  explication: string;
}

/** Heure dans un texte : « 11 h 15 », « 14h45 », « 11:45 », « 15 h ». */
const HEURE = String.raw`\b(?:[01]?\d|2[0-3])\s?(?:h|:)\s?(?:[0-5]\d)?\b`;
const RE_HEURE = new RegExp(HEURE, 'i');

const JARGON = [
  'cluster', 'kubernetes', 'k8s', 'pod', 'down', 'jdbc', 'pool', 'oom', 'timeout', 'rollback', 'hotfix',
  'failover', 'load balancer', 'répartiteur de charge', 'nginx', 'ingress', 'datacenter', 'dns', 'cpu',
  'api gateway', 'bdd', 'sgbd', 'prod', 'déploiement', 'redéploy', 'stacktrace', 'bug',
];
const FAMILIER = ['désolé', 'désolés', 'appli', 'ingés', 'ingé', 'souci', 'soucis', 'ça', 'sont dessus', 'boulot', 'oups', 'galère', 'pb'];

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Mot entier, insensible à la casse ; \b ne connaît pas les lettres accentuées, d'où les classes explicites. */
const motEntier = (mots: string[]) =>
  new RegExp(`(?<![\\p{L}\\d])(?:${mots.map(echapper).join('|')})(?![\\p{L}\\d])`, 'giu');

/** Type probable d'un message, d'après son objet et ses formules. */
export function typeProbable(texte: string): TypeMessage {
  if (/compte rendu/i.test(texte.split('\n')[0] ?? '')) return 'compte-rendu';
  if (/\[RÉTABLI\]|\[RESOLU\]|\[RÉSOLU\]|fonctionne (?:de nouveau )?normalement|est rétabli|a été rétabli/i.test(texte)) return 'fin';
  if (/\[MISE À JOUR|\[MISE A JOUR|ce qui a changé/i.test(texte)) return 'mise-a-jour';
  return 'debut';
}

export interface Regle {
  id: string;
  titre: string;
  gravite: Constat['gravite'];
  /** Types de message concernés. */
  types: TypeMessage[];
  /** Ce que la règle cherche, en clair (affiché sous l'outil). */
  cherche: string;
  explication: string;
  detecter: (texte: string, options: OptionsRelecture) => string[] | boolean;
}

const tous: TypeMessage[] = ['debut', 'mise-a-jour', 'fin', 'compte-rendu'];
const enCours: TypeMessage[] = ['debut', 'mise-a-jour'];

const trouverTous = (re: RegExp, texte: string) => [...texte.matchAll(re)].map((m) => m[0]);

/** Phrases du texte (découpage sur . ! ? et retours à la ligne doubles). */
const phrases = (texte: string) => texte.replace(/\n(?!\n)/g, ' ').split(/(?<=[.!?])\s+|\n\n+/);

export const REGLES: Regle[] = [
  {
    id: 'objet',
    titre: 'Objet vague',
    gravite: 'defaut',
    types: tous,
    cherche: 'une ligne « Objet : » de moins de trois mots',
    explication: "L'objet est souvent la seule ligne lue. Il dit l'état et le service : « [INCIDENT EN COURS] Portail client inaccessible ».",
    detecter: (t) => {
      const m = t.match(/^\s*objet\s*:\s*(.*)$/im);
      if (!m) return false;
      return m[1].trim().split(/\s+/).filter(Boolean).length < 3 ? [m[0].trim()] : false;
    },
  },
  {
    id: 'jargon',
    titre: 'Jargon technique',
    gravite: 'defaut',
    types: ['debut', 'mise-a-jour', 'fin'],
    cherche: `les termes ${JARGON.join(', ')}`,
    explication: "Le lecteur veut savoir ce qu'il ne peut pas faire, pas ce qui est cassé. Décrivez l'effet pour lui (« vous ne pouvez pas valider de commande »).",
    detecter: (t) => trouverTous(motEntier(JARGON), t),
  },
  {
    id: 'familier',
    titre: 'Ton familier',
    gravite: 'defaut',
    types: tous,
    cherche: `les mots ${FAMILIER.join(', ')}, les points d'exclamation répétés`,
    explication: 'Un ton familier donne l’impression que la situation n’est pas prise au sérieux. Phrases complètes, vocabulaire courant, excuses sobres.',
    detecter: (t) => [...trouverTous(motEntier(FAMILIER), t), ...trouverTous(/!{2,}/g, t)],
  },
  {
    id: 'delai-promis',
    titre: 'Délai de résolution promis',
    gravite: 'defaut',
    types: enCours,
    cherche: '« d’ici 30 min », « dans 20 minutes », « devrait être réglé », « sera rétabli à »…',
    explication:
      "Un délai promis sans base sera dépassé, et cité. Annoncez l'heure du prochain point ; une opération en cours se décrit comme une intention (« une opération en cours devrait permettre le rétablissement ; nous vous confirmerons le résultat »).",
    detecter: (t) =>
      trouverTous(
        new RegExp(
          [
            String.raw`(?:d'ici|d’ici|dans|sous)\s+(?:une?|deux|trois|quelques|\d+)\s*(?:min(?:utes?)?|h(?:eures?)?)\b`,
            String.raw`(?:sera|seront|devrait|devraient)\s+(?:être\s+)?(?:réglée?s?|résolue?s?|rétablie?s?|corrigée?s?|de retour|reparti)`,
            String.raw`(?:rétabli|réglé|résolu|corrigé)\s+(?:à|avant|vers)\s+` + HEURE,
          ].join('|'),
          'gi',
        ),
        t,
      ),
  },
  {
    id: 'speculation',
    titre: 'Cause spéculative',
    gravite: 'defaut',
    types: enCours,
    cherche: '« sûrement », « probablement », « sans doute », « a priori », « on pense que », « attaque », « piratage »…',
    explication: "Toute hypothèse publiée devra peut-être être démentie. Dites ce qui est constaté, et que la cause n'est pas encore identifiée, ou qu'une piste est à l'étude.",
    detecter: (t) =>
      trouverTous(/(?<![\p{L}])(?:sûrement|surement|probablement|certainement|sans doute|a priori|on pense que|nous pensons que|il semble(?:rait)? que|attaque|piratage|pirates?|hackers?|cyberattaque)(?![\p{L}])/giu, t),
  },
  {
    id: 'reproche',
    titre: 'Faute rejetée sur un tiers',
    gravite: 'defaut',
    types: tous,
    cherche: 'dans une même phrase, un fournisseur (hébergeur, prestataire, opérateur, éditeur…) et un lien de cause (faute, à cause, suite à, dû à, provoqué)',
    explication:
      "Le reproche public envenime une relation dont on a besoin, et l'analyse révèle souvent une cause partagée. « Un de nos fournisseurs est concerné, nous travaillons avec lui. »",
    detecter: (t) =>
      phrases(t)
        .filter(
          (p) =>
            /(?<![\p{L}])(?:hébergeurs?|fournisseurs?|prestataires?|opérateurs?|éditeurs?|sous-traitants?)(?![\p{L}])/iu.test(p) &&
            /(?<![\p{L}])(?:faute|à cause|suite à|dûe?s? à|due?s? à|provoquée?s? par|causée?s? par|responsables?)(?![\p{L}])/iu.test(p),
        )
        .map((p) => p.trim()),
  },
  {
    id: 'minimisation',
    titre: 'Minimisation',
    gravite: 'defaut',
    types: tous,
    cherche: '« quelques lenteurs », « petit souci », « légère perturbation », « problème mineur »…',
    explication: 'Les utilisateurs savent ce qu’ils subissent : minimiser se voit et détruit la confiance. Décrivez l’effet tel qu’il est.',
    detecter: (t) =>
      trouverTous(
        /(?<![\p{L}])(?:quelques\s+(?:lenteurs|perturbations|difficultés|ralentissements)|(?:petite?s?|légère?s?|légers)\s+(?:souci|soucis|problèmes?|bugs?|incidents?|perturbations?|ralentissements?|dysfonctionnements?|lenteurs?)|(?:problème|incident|dysfonctionnement)s?\s+mineurs?)(?![\p{L}])/giu,
        t,
      ),
  },
  {
    id: 'donnees',
    titre: 'Absence de dommage affirmée',
    gravite: 'conseil',
    types: enCours,
    cherche: '« aucune donnée n’a été… », « vos données sont en sécurité »',
    explication: "On n'affirme l'absence de perte ou de fuite qu'après vérification. Pendant l'incident : « nous vérifions si des données sont concernées ; nous vous tiendrons informés ».",
    detecter: (t) => trouverTous(/aucune\s+(?:\p{L}+\s+ni\s+)?donnée\s+n['’]a\s+été\s+\p{L}+|vos\s+données\s+sont\s+en\s+sécurité/giu, t),
  },
  {
    id: 'prochain-point',
    titre: 'Pas d’heure de prochain point',
    gravite: 'defaut',
    types: enCours,
    cherche: '« prochain point », « prochaine information », « prochaine mise à jour » ou « prochain message » suivi d’une heure',
    explication: 'Sans heure annoncée, les lecteurs rafraîchissent, appellent, ouvrent des tickets. Avec elle, ils savent quand revenir, et l’équipe s’engage à parler même sans nouvelle.',
    detecter: (t) => !new RegExp(String.raw`prochain(?:e)?\s+(?:point|information|mise à jour|message|communication)[^.\n]{0,25}?` + HEURE, 'i').test(t),
  },
  {
    id: 'heure-debut',
    titre: 'Pas d’heure de début',
    gravite: 'conseil',
    types: ['debut'],
    cherche: '« depuis » suivi d’une heure',
    explication: 'L’heure de début permet à chacun de savoir si ce qu’il a fait avant est concerné (une commande, un paiement) et de recouper avec ce qu’il a observé.',
    detecter: (t) => !new RegExp(String.raw`depuis\s+(?:environ\s+)?` + HEURE, 'i').test(t),
  },
  {
    id: 'contournement',
    titre: 'Contournement non mentionné',
    gravite: 'conseil',
    types: ['debut'],
    cherche: '« en attendant », « contournement », « vous pouvez », « reste joignable », « par téléphone »',
    explication: "Un contournement vaut mieux qu'une excuse. S'il n'y en a pas, dites-le : cela évite à chacun de chercher.",
    detecter: (t) => !/en attendant|contournement|vous pouvez|restez?\s+joignables?|par téléphone|aucune solution de remplacement/i.test(t),
  },
  {
    id: 'fuseau',
    titre: 'Heure sans fuseau horaire',
    gravite: 'defaut',
    types: tous,
    cherche: 'une heure, alors qu’aucun fuseau (UTC, heure de Paris, CET/CEST, heure française) n’est indiqué ; seulement si le public est réparti sur plusieurs fuseaux',
    explication: '« 11 h 15 » ne veut rien dire pour un client à Montréal ou à La Réunion. Précisez le fuseau, au moins une fois dans le message.',
    detecter: (t, o) => !!o.plusieursFuseaux && RE_HEURE.test(t) && !/\bUTC\b|\bGMT\b|\bCES?T\b|heure (?:de Paris|française|d['’]été|d['’]hiver)/i.test(t),
  },
  {
    id: 'excuses',
    titre: 'Excuses répétées',
    gravite: 'conseil',
    types: tous,
    cherche: 'plus d’une formule d’excuse dans le même message',
    explication: 'On s’excuse une fois, sincèrement. Des excuses répétées sonnent faux et prennent la place de l’information utile.',
    detecter: (t) => {
      const e = trouverTous(/(?<![\p{L}])(?:excuse[zr]?|excuses|désolée?s?|pardon|regrett(?:ons|é))(?![\p{L}])/giu, t);
      return e.length > 1 ? e : false;
    },
  },
];

/** Applique les règles au texte ; un constat par règle déclenchée. */
export function relire(texte: string, options: OptionsRelecture = {}): Constat[] {
  const type = options.type ?? typeProbable(texte);
  const res: Constat[] = [];
  for (const r of REGLES) {
    if (!r.types.includes(type)) continue;
    const d = r.detecter(texte, options);
    const extraits = Array.isArray(d) ? [...new Set(d.map((x) => x.trim()))] : [];
    if (d === true || extraits.length > 0) {
      res.push({ regle: r.id, titre: r.titre, gravite: r.gravite, extrait: extraits.length ? extraits.join(' · ') : undefined, explication: r.explication });
    }
  }
  return res;
}

export const nombreDefauts = (c: Constat[]) => c.filter((x) => x.gravite === 'defaut').length;

// ---------------------------------------------------------------------------
// Générateur de message à partir de champs (section 19.5)
// ---------------------------------------------------------------------------

export interface ChampsMessage {
  type: 'debut' | 'mise-a-jour' | 'fin';
  /** Le service, avec son article : « le portail client », « l'application de réservation ». */
  service: string;
  /** État vu par l'utilisateur, en un ou deux mots : « inaccessible », « très lent ». */
  etat: string;
  /** Précision sur l'effet : « les pages affichent une erreur 502 ». */
  detail?: string;
  /** Heure de début de l'impact (texte saisi, « 10 h 30 »). */
  debut: string;
  /** Qui est concerné : « Tous les utilisateurs sont concernés. » */
  perimetre?: string;
  /** Heure d'envoi de ce message (mise à jour : affichée dans l'objet). */
  envoi?: string;
  /** Mise à jour : ce qui a changé depuis le message précédent. */
  changement?: string;
  /** Heure du message précédent (mise à jour). */
  precedent?: string;
  cause: 'inconnue' | 'piste' | 'identifiee';
  causeTexte?: string;
  /** Ce que l'on sait des données ou opérations déjà faites. */
  donnees?: string;
  contournement?: string;
  /** Heure du prochain point (début, mise à jour) ou du rétablissement (fin). */
  heure: string;
  /** Fuseau à ajouter après chaque heure (« heure de Paris »), vide si aucun. */
  fuseau?: string;
  signature: string;
}

export interface MessageGenere {
  objet: string;
  texte: string;
  constats: Constat[];
}

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sansArticle = (s: string) => majuscule(s.replace(/^(?:le|la|les)\s+|^l['’]/i, ''));
const phrase = (s: string) => {
  const t = s.trim();
  return t === '' ? '' : majuscule(/[.!?]$/.test(t) ? t : `${t}.`);
};

/** Compose un message à partir des champs, puis le relit et ajoute les contrôles propres aux champs. */
export function genererMessage(c: ChampsMessage, options: { plusieursFuseaux?: boolean } = {}): MessageGenere {
  const fz = c.fuseau?.trim() ? ` (${c.fuseau.trim()})` : '';
  const h = (s: string) => {
    const v = lireHeure(s);
    return Number.isNaN(v) ? s.trim() : formatHeure(v);
  };
  const service = c.service.trim() || 'le service';
  const nom = sansArticle(service);
  const sujet = majuscule(service);
  const detail = c.detail?.trim() ? ` : ${c.detail.trim()}` : '';
  const lignes: string[] = [];
  let objet: string;
  if (c.type === 'fin') {
    objet = `[RÉTABLI] ${nom}`;
    lignes.push(`${sujet} fonctionne normalement depuis ${h(c.heure)}${fz}.${c.debut.trim() ? ` L'interruption avait commencé à ${h(c.debut)}.` : ''}`);
    if (c.cause !== 'inconnue' && c.causeTexte?.trim()) lignes.push(`Cause identifiée à ce stade : ${phrase(c.causeTexte).replace(/^./, (x) => x.toLowerCase())}`);
    else lignes.push("La cause est en cours d'analyse ; nous vous en informerons.");
    lignes.push(phrase(c.donnees ?? ''));
    lignes.push("Si vous constatez encore une anomalie, signalez-la au support en précisant l'heure et la page concernées.");
    lignes.push('Nous vous prions de nous excuser pour la gêne occasionnée.');
  } else {
    const etat = c.etat.trim() || '[état]';
    if (c.type === 'debut') {
      objet = `[INCIDENT EN COURS] ${nom} ${etat}`;
      const depuis = c.debut.trim() ? ` depuis ${h(c.debut)}${fz}` : '';
      lignes.push(`${sujet} est ${etat}${depuis}${detail}.${c.perimetre?.trim() ? ` ${phrase(c.perimetre)}` : ''}`);
      lignes.push('Nos équipes sont mobilisées.');
    } else {
      objet = `[MISE À JOUR${c.envoi?.trim() ? ` ${h(c.envoi)}` : ''}] ${nom} ${etat}`;
      lignes.push(`${sujet} reste ${etat}${detail}.`);
      if (c.changement?.trim()) lignes.push(`Ce qui a changé${c.precedent?.trim() ? ` depuis ${h(c.precedent)}` : ''} : ${c.changement.trim()}`);
    }
    if (c.cause === 'inconnue') lignes.push("La cause n'est pas encore identifiée.");
    else if (c.cause === 'piste') lignes.push(`Une piste est à l'étude${c.causeTexte?.trim() ? ` : ${c.causeTexte.trim().replace(/\.$/, '')}.` : '.'}`);
    else lignes.push(`Cause identifiée à ce stade : ${c.causeTexte?.trim().replace(/\.$/, '') || '[cause]'}.`);
    lignes.push(phrase(c.donnees ?? ''));
    if (c.contournement?.trim()) lignes.push(`En attendant, ${c.contournement.trim().replace(/\.$/, '')}.`);
    if (c.heure.trim()) lignes.push(`Prochaine information : ${h(c.heure)}${fz} au plus tard.`);
    if (c.type === 'debut') lignes.push('Nous vous prions de nous excuser pour la gêne occasionnée.');
  }
  const corps = ['Bonjour,', ...lignes.filter((l) => l !== ''), c.signature.trim()].filter((l) => l !== '').join('\n\n');
  const texte = `Objet : ${objet}\n\n${corps}`;

  const constats = relire(texte, { type: c.type, plusieursFuseaux: options.plusieursFuseaux }).filter((x) => x.regle !== 'contournement');
  if (c.type !== 'fin' && c.heure.trim() && Number.isNaN(lireHeure(c.heure))) {
    constats.push({
      regle: 'heure-illisible',
      titre: 'Heure du prochain point imprécise',
      gravite: 'defaut',
      extrait: c.heure.trim(),
      explication: 'Écrivez une heure précise (« 11 h 15 »), pas « dans la matinée » ni « bientôt ».',
    });
  }
  if (c.type !== 'fin' && !c.contournement?.trim()) {
    constats.push({
      regle: 'contournement',
      titre: 'Aucun contournement indiqué',
      gravite: 'conseil',
      explication:
        "S'il existe un moyen de continuer (téléphone, autre canal, procédure manuelle), donnez-le. S'il n'y en a pas, dites-le dans le champ : « aucune solution de remplacement n'est disponible pour l'instant ».",
    });
  }
  if (c.type === 'debut' && c.cause === 'identifiee') {
    constats.push({
      regle: 'cause-precoce',
      titre: 'Cause affirmée dès le premier message',
      gravite: 'conseil',
      explication: "Dans les premières minutes, la cause est rarement certaine. Si elle l'est, gardez « à ce stade » ; sinon, choisissez « une piste est à l'étude ».",
    });
  }
  return { objet, texte, constats };
}

// ---------------------------------------------------------------------------
// Page de statut (section 19.6)
// ---------------------------------------------------------------------------

export type EtatComposant = 'operationnel' | 'degrade' | 'partiel' | 'indisponible' | 'maintenance';

export const ETATS: Record<EtatComposant, { libelle: string; rang: number }> = {
  operationnel: { libelle: 'Opérationnel', rang: 0 },
  maintenance: { libelle: 'Maintenance', rang: 1 },
  degrade: { libelle: 'Dégradé', rang: 2 },
  partiel: { libelle: 'Partiellement indisponible', rang: 3 },
  indisponible: { libelle: 'Indisponible', rang: 4 },
};

/** État général affiché en tête de page : celui du composant le plus touché. */
export function etatGeneral(etats: EtatComposant[]): string {
  const pire = Math.max(0, ...etats.map((e) => ETATS[e].rang));
  if (pire === 0) return 'Tous les services sont opérationnels';
  if (pire === 1) return 'Maintenance en cours';
  if (pire <= 3) return 'Perturbation partielle';
  return 'Perturbation majeure';
}

export interface Episode {
  composant: string;
  date: string;
  libelle: string;
  etat: Exclude<EtatComposant, 'operationnel'>;
  dureeMin: number;
}

export interface ReglesDispo {
  /** Compter le service dégradé (lent mais utilisable) comme indisponible. */
  degradeCompte: boolean;
  /** Compter la maintenance planifiée et annoncée comme indisponibilité. */
  maintenanceComptee: boolean;
}

/**
 * Disponibilité affichée d'un composant sur une période de `jours` jours : part du temps hors des
 * épisodes comptés. Partiellement indisponible et indisponible comptent toujours ; dégradé et
 * maintenance selon les règles choisies. C'est une convention : la page doit l'annoncer.
 */
export function disponibiliteAffichee(episodes: Episode[], composant: string, jours: number, regles: ReglesDispo): number {
  const total = jours * 1440;
  const perdu = episodes
    .filter((e) => e.composant === composant)
    .filter((e) => (e.etat === 'degrade' ? regles.degradeCompte : e.etat === 'maintenance' ? regles.maintenanceComptee : true))
    .reduce((s, e) => s + e.dureeMin, 0);
  return (total - perdu) / total;
}

/** Historique fictif de la page de statut TechCorp au 16 février 2026 (90 jours). */
export const HISTORIQUE: Episode[] = [
  { composant: 'Portail client', date: '2026-02-16', libelle: 'Portail client inaccessible', etat: 'indisponible', dureeMin: 70 },
  { composant: 'API partenaires', date: '2026-01-15', libelle: 'Lenteurs', etat: 'degrade', dureeMin: 35 },
  { composant: 'Paiement', date: '2025-12-02', libelle: 'Maintenance planifiée', etat: 'maintenance', dureeMin: 60 },
];

export const COMPOSANTS = ['Portail client', 'API partenaires', 'Paiement', 'Support téléphonique'];

// --- Qui met la page à jour ? -------------------------------------------------

/** Scénario minute par minute, de 10 h 00 (indice 0) à 12 h 00 : panne réelle et sonde externe. */
export interface ScenarioStatut {
  origine: number;
  /** true : le service est réellement indisponible pendant cette minute. */
  reel: boolean[];
  /** true : la sonde externe est en alerte pendant cette minute. */
  sonde: boolean[];
}

/**
 * Fil rouge, reconstitué : panne de 10 h 30 à 10 h 50, rétablissement de 5 min après le
 * redémarrage, rechute de 10 h 55 à 11 h 45. La sonde passe en alerte après 7 minutes d'échecs
 * consécutifs (alerte à 10 h 36, comme dans le ticket) et revient au vert au premier succès.
 * À 10 h 10, une fausse alerte de 4 minutes (incident réseau du côté de la sonde) est ajoutée
 * pour l'exercice : elle ne figure pas dans le livre.
 */
export function scenarioFilRouge(): ScenarioStatut {
  const n = 120;
  const reel = Array.from({ length: n }, (_, t) => (t >= 30 && t < 50) || (t >= 55 && t < 105));
  const sonde = reel.map((_, t) => {
    if (t >= 10 && t < 14) return true;
    if (t < 6) return false;
    for (let k = t - 6; k <= t; k++) if (!reel[k]) return false;
    return true;
  });
  return { origine: 10 * 60, reel, sonde };
}

export type Politique = 'sonde' | 'manuelle';

/** Fil rouge : la page passe en panne avec le premier message (10 h 45) et revient au vert à 11 h 45. */
export const MANUELLE_FIL_ROUGE: [number, number][] = [[45, 105]];

/**
 * État affiché par la page (true : panne affichée) minute par minute. « sonde » : la page suit la
 * sonde externe sans intervention humaine. « manuelle » : une personne passe la page en panne
 * puis au vert aux heures données (indices de minutes [début, fin)).
 */
export function pageAffichee(s: ScenarioStatut, politique: Politique, manuelle: [number, number][] = MANUELLE_FIL_ROUGE): boolean[] {
  if (politique === 'sonde') return [...s.sonde];
  return s.reel.map((_, t) => manuelle.some(([a, b]) => t >= a && t < b));
}

export interface BilanPage {
  /** Minutes où la page affiche « opérationnel » pendant une panne réelle. */
  optimiste: number;
  /** Minutes où la page affiche une panne qui n'existe pas (ou plus). */
  pessimiste: number;
  /** Nombre de changements d'état visibles par les clients. */
  changements: number;
  /** Minutes où la page est inaccessible (hébergée avec le service). */
  inaccessible: number;
}

export function bilanPage(s: ScenarioStatut, affiche: boolean[], hebergementCommun: boolean): BilanPage {
  let optimiste = 0;
  let pessimiste = 0;
  let changements = 0;
  let inaccessible = 0;
  for (let t = 0; t < s.reel.length; t++) {
    if (hebergementCommun && s.reel[t]) {
      inaccessible++;
      continue;
    }
    if (s.reel[t] && !affiche[t]) optimiste++;
    if (!s.reel[t] && affiche[t]) pessimiste++;
  }
  for (let t = 1; t < affiche.length; t++) if (affiche[t] !== affiche[t - 1]) changements++;
  return { optimiste, pessimiste, changements, inaccessible };
}

/** Intervalles [début, fin) où la valeur est vraie, en heures de la journée. */
export function intervalles(serie: boolean[], origine: number): [number, number][] {
  const res: [number, number][] = [];
  let debut: number | null = null;
  serie.forEach((v, t) => {
    if (v && debut === null) debut = t;
    if (!v && debut !== null) {
      res.push([origine + debut, origine + t]);
      debut = null;
    }
  });
  if (debut !== null) res.push([origine + debut, origine + serie.length]);
  return res;
}

// ---------------------------------------------------------------------------
// Messages des pages : modèles du fil rouge (corrigés) et message de l'exercice
// ---------------------------------------------------------------------------


export const MODELE_DEBUT = `Objet : [INCIDENT EN COURS] Portail client inaccessible

Bonjour,

Le portail client est inaccessible depuis 10 h 30 : les pages affichent
une erreur 502. Tous les utilisateurs sont concernés.

Nos équipes sont mobilisées. La cause n'est pas encore identifiée.

En attendant, les commandes urgentes peuvent être passées par téléphone
au 01 00 00 00 00 (numéro fictif), de 8 h à 18 h.

Prochaine information : 11 h 15 au plus tard, ici et sur
https://statut.techcorp.example

Nous vous prions de nous excuser pour la gêne occasionnée.
Le support TechCorp`;

export const MODELE_MAJ = `Objet : [MISE À JOUR 11 h 15] Portail client inaccessible

Bonjour,

Le portail reste inaccessible.

Ce qui a changé depuis 10 h 45 : un redémarrage a rétabli le service
quelques minutes, sans succès durable. Une piste sérieuse est à l'étude :
elle concerne la mise à jour du portail installée ce matin.

Les commandes enregistrées avant 10 h 30 sont bien conservées : nous l'avons vérifié.
Le contournement par téléphone reste disponible.

Prochaine information : 11 h 45 au plus tard.
Le support TechCorp`;

export const MODELE_FIN = `Objet : [RÉTABLI] Portail client

Bonjour,

Le portail client fonctionne normalement depuis 11 h 45. L'interruption
a duré 1 h 15, de 10 h 30 à 11 h 45, avec un bref rétablissement vers 10 h 50.

Cause identifiée à ce stade : la mise à jour installée ce matin contenait
un défaut, qui a saturé la mémoire des serveurs. Nous sommes revenus à la
version précédente.

Si vous constatez encore une anomalie, écrivez à support@techcorp.example
en précisant l'heure et la page concernées.

Un compte rendu détaillé, avec les mesures prises pour éviter que cela
se reproduise, vous sera adressé d'ici le vendredi 20 février.

Nous vous prions à nouveau de nous excuser.
Le support TechCorp`;

export const COMPTE_RENDU = `Objet : Compte rendu de l'interruption du portail client du 16 février

Le lundi 16 février, de 10 h 30 à 11 h 45, le portail client a été
inaccessible. Voici ce qui s'est passé et ce que nous changeons.

Ce qui s'est passé
La mise à jour installée à 8 h 40 contenait un défaut : chaque requête
ouvrait une connexion à la base de données sans la refermer. La mémoire des
serveurs s'est remplie en un peu moins de deux heures, jusqu'à l'arrêt du
service. Nos tests préalables, trop courts et réalisés avec moins de trafic
qu'en production, ne l'ont pas révélé.

Ce que cela a eu comme conséquence pour vous
Le portail était inaccessible. Aucune commande ni donnée n'a été perdue.

Ce que nous avons fait
Nous sommes revenus à la version précédente à 11 h 45. La version
corrigée a été installée le 19 février.

Ce que nous changeons
- D'ici le 25 février : une alerte préviendra l'équipe dès que la mémoire
  augmente anormalement, avant toute gêne pour vous.
- D'ici le 13 mars : chaque mise à jour sera testée pendant huit heures,
  avec un trafic comparable au vôtre.
- D'ici le 31 mars : les mises à jour seront installées d'abord sur un seul
  serveur, observé 30 minutes, avant d'être généralisées.

Nous vous prions de nous excuser pour cette interruption.`;

export const MAUVAIS = `Objet : Problème

Suite à un souci sur le cluster Kubernetes de notre hébergeur, l'appli
est down. Nos ingés sont dessus, ça devrait être réglé d'ici 30 min.
Désolé !!`;

export const CORRIGE = `Objet : [INCIDENT EN COURS] Application de réservation indisponible

Bonjour,

Depuis 14 h 10, l'application de réservation est indisponible pour
l'ensemble des utilisateurs. Nos équipes et notre hébergeur sont mobilisés ;
la cause est en cours d'analyse.

Nous vérifions que les réservations déjà confirmées ne sont pas touchées et
vous le confirmerons au prochain point. En cas d'urgence, notre équipe reste
joignable au 01 00 00 00 00 (numéro fictif).

Prochaine information à 14 h 45 au plus tard, ici et sur notre page de statut.

Nous vous prions de nous excuser pour la gêne occasionnée.`;


export const PIEGE = `Objet : [MISE À JOUR] Messagerie

Bonjour,

La messagerie rencontre quelques lenteurs depuis 9 h. C'est probablement
lié à la mise à jour de notre éditeur, à cause de laquelle les serveurs
saturent. Aucune donnée n'a été perdue. Le service sera rétabli à 11 h.

Nous vous prions de nous excuser. Encore désolés pour la gêne !`;
