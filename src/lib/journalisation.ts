// Calculs et analyses du chapitre 14 (journalisation : principes et cadre).
//
// Fonctions pures, sans dépendance : elles servent aux composants interactifs des pages et sont
// vérifiées par tests/journalisation.test.ts (npm test). Toute valeur chiffrée citée dans une
// page doit pouvoir être recalculée ici.

// ---------------------------------------------------------------------------
// Syslog : sévérités, facilities, priorité (RFC 5424, section 6.2.1)
// ---------------------------------------------------------------------------

export interface Severite {
  code: number;
  nom: string;
  motCle: string;
  description: string;
}

export const SEVERITES: Severite[] = [
  { code: 0, nom: 'Emergency', motCle: 'emerg', description: 'système inutilisable' },
  { code: 1, nom: 'Alert', motCle: 'alert', description: 'action immédiate requise' },
  { code: 2, nom: 'Critical', motCle: 'crit', description: 'conditions critiques' },
  { code: 3, nom: 'Error', motCle: 'err', description: "conditions d'erreur" },
  { code: 4, nom: 'Warning', motCle: 'warning', description: 'avertissement' },
  { code: 5, nom: 'Notice', motCle: 'notice', description: 'normal mais significatif' },
  { code: 6, nom: 'Informational', motCle: 'info', description: 'information' },
  { code: 7, nom: 'Debug', motCle: 'debug', description: 'mise au point' },
];

/** Les 24 facilities de la RFC 5424 (tableau 1), avec les mots-clés de rsyslog. */
export const FACILITIES: { code: number; motCle: string; description: string }[] = [
  { code: 0, motCle: 'kern', description: 'noyau' },
  { code: 1, motCle: 'user', description: 'programmes des utilisateurs' },
  { code: 2, motCle: 'mail', description: 'messagerie' },
  { code: 3, motCle: 'daemon', description: 'services système' },
  { code: 4, motCle: 'auth', description: 'authentification' },
  { code: 5, motCle: 'syslog', description: 'messages internes du démon syslog' },
  { code: 6, motCle: 'lpr', description: 'impression' },
  { code: 7, motCle: 'news', description: 'forums (NNTP)' },
  { code: 8, motCle: 'uucp', description: 'UUCP' },
  { code: 9, motCle: 'cron', description: 'tâches planifiées' },
  { code: 10, motCle: 'authpriv', description: "authentification, messages réservés à l'administration" },
  { code: 11, motCle: 'ftp', description: 'FTP' },
  { code: 12, motCle: 'ntp', description: 'NTP' },
  { code: 13, motCle: 'security', description: 'audit des journaux' },
  { code: 14, motCle: 'console', description: 'alertes des journaux' },
  { code: 15, motCle: 'cron2', description: 'tâches planifiées (second démon)' },
  ...Array.from({ length: 8 }, (_, i) => ({ code: 16 + i, motCle: `local${i}`, description: 'libre, pour vos applications' })),
];

/** PRI = facility × 8 + sévérité (RFC 5424, section 6.2.1). */
export function pri(facility: number, severite: number): number {
  if (!Number.isInteger(facility) || facility < 0 || facility > 23) throw new RangeError('Facility entre 0 et 23.');
  if (!Number.isInteger(severite) || severite < 0 || severite > 7) throw new RangeError('Sévérité entre 0 et 7.');
  return facility * 8 + severite;
}

/** Décompose une priorité : 131 → facility 16 (local0), sévérité 3 (err). */
export function decomposerPri(p: number): { facility: number; severite: number } {
  if (!Number.isInteger(p) || p < 0 || p > 191) throw new RangeError('Priorité entre 0 et 191.');
  return { facility: Math.floor(p / 8), severite: p % 8 };
}

/** Sélecteur rsyslog « facility.sévérité » : ce niveau et tous les plus graves. */
export function selecteurRetient(severiteSelecteur: number, severiteMessage: number): boolean {
  return severiteMessage <= severiteSelecteur;
}

export interface LigneSyslog {
  format: 'RFC 5424' | 'RFC 3164';
  pri: number;
  facility: number;
  severite: number;
  horodatage: string;
  machine: string;
  application: string;
  message: string;
  /** Ce qui manque à la ligne pour être corrélée sans ambiguïté. */
  manques: string[];
}

const RE_5424 = /^<(\d{1,3})>1 (\S+) (\S+) (\S+) (\S+) (\S+) (-|(?:\[.*?\])+) ?(.*)$/;
const RE_3164 = /^<(\d{1,3})>([A-Z][a-z]{2} [ \d]\d \d\d:\d\d:\d\d) (\S+) ([^:[\s]+)(?:\[\d+\])?: ?(.*)$/;

/** Analyse une trame syslog au format RFC 5424 ou RFC 3164 (BSD). Renvoie null si illisible. */
export function analyserLigneSyslog(ligne: string): LigneSyslog | null {
  const t = ligne.trim();
  let m = RE_5424.exec(t);
  if (m) {
    const p = Number(m[1]);
    if (p > 191) return null;
    const { facility, severite } = decomposerPri(p);
    const horodatage = m[2];
    const manques: string[] = [];
    if (horodatage === '-') manques.push('horodatage');
    else if (!/(Z|[+-]\d\d:\d\d)$/.test(horodatage)) manques.push('fuseau horaire');
    return {
      format: 'RFC 5424',
      pri: p,
      facility,
      severite,
      horodatage,
      machine: m[3],
      application: m[4],
      message: m[8],
      manques,
    };
  }
  m = RE_3164.exec(t);
  if (m) {
    const p = Number(m[1]);
    if (p > 191) return null;
    const { facility, severite } = decomposerPri(p);
    return {
      format: 'RFC 3164',
      pri: p,
      facility,
      severite,
      horodatage: m[2],
      machine: m[3],
      application: m[4],
      message: m[5],
      manques: ['année', 'fuseau horaire', 'fraction de seconde'],
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Python logging et syslog
// ---------------------------------------------------------------------------

/** Correspondance de logging.handlers.SysLogHandler.priority_map (Python 3.13). */
export const PYTHON_VERS_SYSLOG: Record<string, number> = { DEBUG: 7, INFO: 6, WARNING: 4, ERROR: 3, CRITICAL: 2 };

// ---------------------------------------------------------------------------
// Ce qu'il ne faut jamais journaliser
// ---------------------------------------------------------------------------

export interface Detection {
  type: string;
  extrait: string;
  gravite: 'interdit' | 'donnee-personnelle';
  conseil: string;
}

/** Algorithme de Luhn : distingue un numéro de carte plausible d'une suite de chiffres. */
export function luhnValide(chiffres: string): boolean {
  const d = chiffres.replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let somme = 0;
  for (let i = 0; i < d.length; i++) {
    let c = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      c *= 2;
      if (c > 9) c -= 9;
    }
    somme += c;
  }
  return somme % 10 === 0;
}

const REGLES: { type: string; re: RegExp; gravite: Detection['gravite']; conseil: string; filtre?: (m: string) => boolean }[] = [
  {
    type: 'Mot de passe',
    re: /\b(?:mot_de_passe|mdp|password|passwd|pwd)\s*[=:]\s*("[^"]*"|\S+)/gi,
    gravite: 'interdit',
    conseil: "Ne jamais le journaliser, même erroné : écrire « échec d'authentification » et l'identifiant du compte.",
  },
  {
    type: "En-tête Authorization ou jeton d'accès",
    re: /\b(?:authorization\s*[=:]\s*(?:bearer|basic)\s+\S+|bearer\s+[A-Za-z0-9._~+/-]{16,}=*)/gi,
    gravite: 'interdit',
    conseil: "Permet de se faire passer pour l'utilisateur : ne rien écrire, ou les 4 derniers caractères.",
  },
  {
    type: 'Jeton JWT',
    re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
    gravite: 'interdit',
    conseil: "Un jeton complet donne accès au compte jusqu'à son expiration.",
  },
  {
    type: "Jeton ou clé dans un paramètre (URL, champ)",
    re: /\b(?:token|access_token|api_key|apikey|secret|cle_api|session)\s*[=:]\s*[^\s&"]{6,}/gi,
    gravite: 'interdit',
    conseil: "Passer les jetons dans un en-tête ou le corps ; à défaut, filtrer le journal d'accès.",
  },
  {
    type: 'Numéro de carte bancaire',
    re: /\b(?:\d[ -]?){13,19}\b/g,
    gravite: 'interdit',
    conseil: 'PCI DSS exige de le rendre illisible partout où il est stocké : garder au plus les quatre derniers chiffres.',
    filtre: (m) => luhnValide(m),
  },
  {
    type: 'Adresse électronique',
    re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    gravite: 'donnee-personnelle',
    conseil: 'Donnée personnelle : la remplacer par un identifiant interne ou un pseudonyme HMAC.',
  },
  {
    type: 'Adresse IP',
    re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
    gravite: 'donnee-personnelle',
    conseil: 'Donnée personnelle : indispensable dans un journal de sécurité, tronquée ou pseudonymisée ailleurs, selon un choix documenté.',
  },
];

/** Repère dans une ligne de journal les valeurs qui n'ont rien à y faire, et les données personnelles. */
export function detecterSensibles(ligne: string): Detection[] {
  const res: Detection[] = [];
  const pris: [number, number][] = [];
  for (const r of REGLES) {
    for (const m of ligne.matchAll(r.re)) {
      const debut = m.index ?? 0;
      const fin = debut + m[0].length;
      if (r.filtre && !r.filtre(m[0])) continue;
      if (pris.some(([a, b]) => debut < b && fin > a)) continue; // déjà couvert par une règle plus grave
      pris.push([debut, fin]);
      res.push({ type: r.type, extrait: m[0].trim(), gravite: r.gravite, conseil: r.conseil });
    }
  }
  return res;
}

/** Tronque le dernier octet d'une adresse IPv4 : 192.0.2.10 → 192.0.2.0. */
export function tronquerIPv4(ip: string): string {
  const o = ip.split('.');
  if (o.length !== 4) throw new RangeError('Adresse IPv4 attendue.');
  return `${o[0]}.${o[1]}.${o[2]}.0`;
}

/**
 * Probabilité d'au moins une collision entre `n` pseudonymes tirés sur `bits` bits
 * (approximation du paradoxe des anniversaires : 1 − exp(−n² / 2^(bits+1))).
 */
export function probabiliteCollision(n: number, bits: number): number {
  return -Math.expm1(-(n * n) / 2 ** (bits + 1));
}

// ---------------------------------------------------------------------------
// Rotation (logrotate) et piège de find -mtime
// ---------------------------------------------------------------------------

export interface OptionsRotation {
  rotate: number;
  compress: boolean;
  delaycompress: boolean;
  dateext: boolean;
}

export interface FichierJournal {
  nom: string;
  /** Jour de l'écriture du contenu (1 = premier jour). */
  jour: number;
  compresse: boolean;
}

const date = (debut: Date, jour: number) => {
  const d = new Date(debut.getTime() + (jour - 1) * 86400000);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
};

/**
 * Simule `jours` rotations quotidiennes d'un fichier `base` qui reçoit des lignes chaque jour,
 * comme logrotate avec `daily` et `create` : renvoie les fichiers présents après la dernière
 * rotation (le fichier courant, vide, puis les archives de la plus récente à la plus ancienne).
 * Avec dateext, l'archive porte la date de la rotation, c'est-à-dire le lendemain du contenu.
 */
export function simulerRotation(
  base: string,
  jours: number,
  o: OptionsRotation,
  debut = new Date(Date.UTC(2026, 11, 1)),
): FichierJournal[] {
  if (!Number.isInteger(o.rotate) || o.rotate < 0) throw new RangeError('rotate : entier positif ou nul.');
  // archives[0] = la plus récente ; chaque archive garde le jour de son contenu
  let archives: { jour: number }[] = [];
  for (let j = 1; j <= jours; j++) {
    archives = [{ jour: j }, ...archives].slice(0, o.rotate);
  }
  const fichiers: FichierJournal[] = [{ nom: base, jour: jours + 1, compresse: false }];
  archives.forEach((a, i) => {
    const compresse = o.compress && !(o.delaycompress && i === 0);
    const suffixe = o.dateext ? `-${date(debut, a.jour + 1)}` : `.${i + 1}`;
    fichiers.push({ nom: `${base}${suffixe}${compresse ? '.gz' : ''}`, jour: a.jour, compresse });
  });
  return fichiers;
}

/**
 * `find -mtime +n` retient un fichier si son âge, arrondi à l'entier inférieur en jours,
 * est strictement supérieur à n : `+7` veut dire « au moins 8 jours révolus ».
 */
export function findMtimePlus(ageJours: number, n: number): boolean {
  return Math.floor(ageJours) > n;
}

/** Âge maximal (jours révolus) d'une archive avec `rotate n` et une rotation par jour. */
export function ageMaxArchive(rotate: number): number {
  return rotate;
}

// ---------------------------------------------------------------------------
// Heure juste
// ---------------------------------------------------------------------------

/** Heure locale de Paris (texte) d'un instant UTC, avec l'abréviation du fuseau. */
export function heureParis(isoUtc: string): string {
  const d = new Date(isoUtc);
  const f = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  return f.format(d);
}

/** Décalage (en heures) de l'heure de Paris par rapport à UTC à un instant donné. */
export function decalageParisH(isoUtc: string): number {
  const d = new Date(isoUtc);
  const parties = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    hour: 'numeric',
    hour12: false,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    minute: 'numeric',
  }).formatToParts(d);
  const v = (t: string) => Number(parties.find((p) => p.type === t)?.value);
  const local = Date.UTC(v('year'), v('month') - 1, v('day'), v('hour') % 24, v('minute'));
  return Math.round((local - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes())) / 3600000);
}
