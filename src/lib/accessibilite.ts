// Règles et calculs du chapitre 26 : accessibilité numérique (partie VII du livre).
//
// Fonctions pures, sans dépendance externe : elles servent aux composants interactifs des pages
// du chapitre et sont vérifiées par tests/accessibilite.test.ts (npm test).
//
// Ces outils illustrent des règles de droit : ils ne remplacent pas l'avis d'un juriste.

import { ajouterMois, type ElementClassement } from './rgpd.ts';

// ---------------------------------------------------------------------------
// 26.2 Les deux régimes
// ---------------------------------------------------------------------------

/** Chiffre d'affaires réalisé en France, moyenne des trois derniers exercices (décret n° 2019-768). */
export const SEUIL_ARTICLE_47_ME = 250;

export type ServiceListe = 'aucun' | 'commerce' | 'banque' | 'telecom' | 'transport' | 'medias' | 'livre';

export const SERVICES_LISTES: { cle: ServiceListe; libelle: string; regulateurs: string }[] = [
  { cle: 'aucun', libelle: 'Aucun de ces services', regulateurs: '' },
  { cle: 'commerce', libelle: 'Commerce électronique', regulateurs: '' },
  { cle: 'banque', libelle: 'Services bancaires', regulateurs: 'ACPR, AMF, Banque de France' },
  { cle: 'telecom', libelle: 'Communications électroniques', regulateurs: 'Arcep' },
  { cle: 'transport', libelle: 'Transport de voyageurs', regulateurs: '' },
  { cle: 'medias', libelle: 'Accès aux médias audiovisuels', regulateurs: 'Arcom' },
  { cle: 'livre', libelle: 'Livres numériques', regulateurs: '' },
];

export interface ProfilOrganisme {
  /** Personne morale de droit public, délégataire de service public ou organisme assimilé. */
  public: boolean;
  /** Moyenne du chiffre d'affaires en France sur trois exercices, en millions d'euros. */
  caFrance: number;
  /** Service fourni à des consommateurs. */
  service: ServiceListe;
  effectif: number;
  /** Chiffre d'affaires annuel et total du bilan, en millions d'euros. */
  ca: number;
  bilan: number;
}

/** Microentreprise (directive (UE) 2019/882, art. 3, point 23) : effectif ET (CA OU bilan). */
export function microentreprise(p: Pick<ProfilOrganisme, 'effectif' | 'ca' | 'bilan'>): boolean {
  return p.effectif < 10 && (p.ca <= 2 || p.bilan <= 2);
}

export interface Regimes {
  article47: { applicable: boolean; motif: string; controleTechnique: boolean };
  directive: { applicable: boolean; motif: string; controleurs: string };
}

export function regimes(p: ProfilOrganisme): Regimes {
  const grande = p.caFrance > SEUIL_ARTICLE_47_ME;
  const service = SERVICES_LISTES.find((s) => s.cle === p.service)!;
  const micro = microentreprise(p);
  return {
    article47: {
      applicable: p.public || grande,
      motif: p.public
        ? 'organisme public ou chargé d’un service public'
        : grande
          ? 'plus de 250 M€ de chiffre d’affaires en France'
          : 'ni organisme public, ni plus de 250 M€ de chiffre d’affaires en France',
      // Pour les grandes entreprises, l'Arcom ne contrôle que les obligations déclaratives
      controleTechnique: p.public,
    },
    directive: {
      applicable: p.service !== 'aucun' && !micro,
      motif:
        p.service === 'aucun'
          ? 'aucun service de la liste'
          : micro
            ? 'microentreprise prestataire de services : exonérée'
            : `service de la liste : ${service.libelle.toLowerCase()}`,
      controleurs: ['DGCCRF', service.regulateurs].filter(Boolean).join(', '),
    },
  };
}

export const PROFILS: { libelle: string; profil: ProfilOrganisme; commentaire: string }[] = [
  {
    libelle: 'Mairie',
    profil: { public: true, caFrance: 0, service: 'aucun', effectif: 80, ca: 0, bilan: 0 },
    commentaire: 'Site, démarches en ligne et intranet relèvent de l’article 47.',
  },
  {
    libelle: 'Régie de transport',
    profil: { public: true, caFrance: 40, service: 'transport', effectif: 400, ca: 40, bilan: 60 },
    commentaire: 'Les deux régimes se cumulent : personne publique, et transport de voyageurs.',
  },
  {
    libelle: 'Grande banque',
    profil: { public: false, caFrance: 900, service: 'banque', effectif: 5000, ca: 900, bilan: 20000 },
    commentaire: 'Les deux régimes : l’article 47 par la taille, la directive par l’activité.',
  },
  {
    libelle: 'Boutique en ligne, 12 salariés',
    profil: { public: false, caFrance: 3, service: 'commerce', effectif: 12, ca: 3, bilan: 1.5 },
    commentaire: 'Dix personnes ou plus : pas d’exonération, même avec un petit bilan.',
  },
  {
    libelle: 'Boutique en ligne, 6 salariés',
    profil: { public: false, caFrance: 1, service: 'commerce', effectif: 6, ca: 1, bilan: 0.5 },
    commentaire: 'Exonérée. Rendre le site accessible reste une bonne idée : ses clients n’ont pas disparu.',
  },
  {
    libelle: 'Industriel sans vente en ligne',
    profil: { public: false, caFrance: 600, service: 'aucun', effectif: 2500, ca: 1200, bilan: 900 },
    commentaire: 'L’article 47 s’applique par la taille, même sans service aux consommateurs.',
  },
];

// ---------------------------------------------------------------------------
// 26.4 État de conformité et validité de la déclaration
// ---------------------------------------------------------------------------

export type EtatConformite = 'totale' | 'partielle' | 'non';

export const LIBELLES_ETAT: Record<EtatConformite, string> = {
  totale: 'totalement conforme',
  partielle: 'partiellement conforme',
  non: 'non conforme',
};

/**
 * État à afficher. RGAA 4.1.2 : 100 %, au moins 50 %, moins de 50 % ou pas d'audit valide.
 * RGAA 5 (bêta de décembre 2026) : « partiellement conforme » suppose aussi l'absence de point bloquant.
 */
export function etatConformite(version: '4' | '5', auditValide: boolean, taux: number, pointBloquant: boolean): EtatConformite {
  if (!auditValide) return 'non';
  if (taux >= 100) return 'totale';
  if (taux >= 50 && !(version === '5' && pointBloquant)) return 'partielle';
  return 'non';
}

/** Dernier jour de validité : trois ans après la publication, sauf refonte entre-temps. */
export function validiteDeclaration(publiee: number, controle: number, refonte: boolean): { limite: number; valide: boolean } {
  const limite = ajouterMois(publiee, 36);
  return { limite, valide: !refonte && controle <= limite };
}

// ---------------------------------------------------------------------------
// 26.5 Contrastes
// ---------------------------------------------------------------------------

export type RVB = [number, number, number];

/** Lit « #1e1e1e », « 1e1e1e » ou « #abc ». Null si illisible. */
export function lireCouleur(saisie: string): RVB | null {
  let h = saisie.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RVB;
}

export const versHexa = (c: RVB): string => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Luminance relative (définition des WCAG 2.2). */
export function luminance(c: RVB): number {
  const [r, v, b] = c.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

export function contraste(a: RVB, b: RVB): number {
  const [clair, fonce] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (fonce + 0.05);
}

export const SEUIL_TEXTE = 4.5;
export const SEUIL_GRAPHIQUE = 3;

/**
 * Variante la plus proche qui atteint le seuil sur ce fond, en éclaircissant ou en assombrissant
 * par pas de 1 %. Null si aucune variante ne convient.
 */
export function variante(couleur: RVB, fond: RVB, seuil: number): RVB | null {
  for (let pas = 0; pas <= 100; pas++) {
    for (const cible of [0, 255]) {
      const c = couleur.map((v) => Math.round(v + ((cible - v) * pas) / 100)) as RVB;
      if (contraste(c, fond) >= seuil) return c;
    }
  }
  return null;
}

/** Contraste affiché : tronqué, jamais arrondi vers le haut (4,49 ne devient pas 4,5). */
export const formatContraste = (r: number): string =>
  `${(Math.floor(r * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}:1`;

export const PALETTE = [
  { nom: 'Normal', hexa: '#2e7d32' },
  { nom: 'Critique', hexa: '#c62828' },
  { nom: 'Avertissement', hexa: '#f9a825' },
  { nom: 'Heure de mise à jour', hexa: '#aaaaaa' },
];

export const FONDS = [
  { nom: 'Thème clair', hexa: '#ffffff' },
  { nom: 'Thème sombre', hexa: '#1e1e1e' },
];

// ---------------------------------------------------------------------------
// 26.5 Une page d'état : ce qui est vu, entendu et atteint au clavier
// ---------------------------------------------------------------------------

export type VersionPage = 'avant' | 'apres';

export const SERVICES_ETAT = [
  { nom: 'Messagerie', classe: 'ok', signe: '✓', texte: 'Opérationnel' },
  { nom: 'Portail clients', classe: 'ko', signe: '✕', texte: 'Interrompu depuis 10 h 05' },
  { nom: 'Téléphonie', classe: 'degrade', signe: '!', texte: 'Dégradé : appels entrants retardés' },
] as const;

/** Restitution simplifiée : chaque lecteur d'écran a ses propres formulations. */
export const RESTITUTION: Record<VersionPage, string[]> = {
  avant: [
    'État des services',
    'Image, logo.png',
    'Mis à jour il y a 30 s',
    ...SERVICES_ETAT.map((s) => s.nom),
    'Actualiser',
    'Zone d’édition, Votre courriel pour être prévenu',
  ],
  apres: [
    'Image, Exemple SA',
    'Titre de niveau 1, État des services',
    'Dernière mise à jour : 7 décembre 2026, 10 h 42',
    '2 services sur 3 rencontrent un problème.',
    'Tableau, État de chaque service, 2 colonnes',
    ...SERVICES_ETAT.map((s) => `${s.nom}, État, ${s.texte}`),
    'Bouton, Actualiser la page',
    'Zone d’édition, Votre courriel pour être prévenu du rétablissement',
    'Bouton, M’abonner',
  ],
};

export const CLAVIER: Record<VersionPage, string[]> = {
  avant: ['Champ « Votre courriel »'],
  apres: ['Bouton « Actualiser la page »', 'Champ « Votre courriel »', 'Bouton « M’abonner »'],
};

// ---------------------------------------------------------------------------
// 26.6 Quelle méthode trouve quel défaut ?
// ---------------------------------------------------------------------------

export type Methode = 'automatique' | 'manuel';

export const METHODES: { cle: Methode; libelle: string }[] = [
  { cle: 'automatique', libelle: 'Trouvé par l’outil automatique' },
  { cle: 'manuel', libelle: 'Invisible pour l’outil' },
];

/** Résultats de pa11y 10.0.0 (axe et HTML_CodeSniffer) sur la première version de la page d'état. */
export const DEFAUTS_PAGE: ElementClassement<Methode>[] = [
  {
    id: 'alt',
    texte: 'Le logo n’a pas d’attribut alt',
    attendu: 'automatique',
    pourquoi: 'L’absence d’un attribut se mesure. L’outil ne saurait pas dire, en revanche, si le texte est juste.',
  },
  {
    id: 'pastilles',
    texte: 'L’état des services n’est donné que par des pastilles de couleur',
    attendu: 'manuel',
    pourquoi: 'L’outil voit un élément vide. Il ignore qu’il porte l’information principale de la page.',
  },
  {
    id: 'gris',
    texte: 'L’heure de mise à jour est en gris clair sur blanc',
    attendu: 'automatique',
    pourquoi: 'Un contraste se calcule : 2,32:1, pour 4,5:1 demandés.',
  },
  {
    id: 'bouton',
    texte: 'Le bouton « Actualiser » est un div cliquable',
    attendu: 'manuel',
    pourquoi: 'Pour l’outil, c’est un texte ordinaire. Un essai au clavier révèle le défaut en quelques secondes.',
  },
  {
    id: 'refresh',
    texte: 'La page se recharge toutes les 30 secondes',
    attendu: 'automatique',
    pourquoi: 'Une balise meta « refresh » se détecte. Un rechargement lancé par un script pourrait lui échapper.',
  },
  {
    id: 'titre',
    texte: 'Le titre de la page est un div en gras',
    attendu: 'manuel',
    pourquoi: 'L’outil ne devine pas qu’un texte en gras sert de titre.',
  },
  {
    id: 'langue',
    texte: 'La langue de la page n’est pas déclarée',
    attendu: 'automatique',
    pourquoi: 'L’attribut lang manque. Sans lui, un lecteur d’écran peut lire le français avec une prononciation anglaise.',
  },
  {
    id: 'tableau',
    texte: 'Le tableau n’a pas d’en-têtes',
    attendu: 'manuel',
    pourquoi: 'Les deux moteurs utilisés ici n’ont rien signalé. Un lecteur d’écran, lui, n’annonce aucune colonne.',
  },
];
