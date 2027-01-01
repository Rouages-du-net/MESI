import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import { readdirSync } from 'node:fs';
import { diagrammesIntegration } from './src/lib/diagrammes.mjs';

const siteUrl = process.env.SITE_URL || 'https://mesi.rouages.net';

// Barre latérale : une partie par grand thème du livre, un groupe par chapitre.
// Seuls les chapitres déjà adaptés y figurent ; le plan complet est sur la page « Plan du cours ».
const chapitre = (dir, label) => ({
  label,
  items: [{ autogenerate: { directory: dir } }],
});

// L'adresse d'un dossier de chapitre (/partie/chapitre/) mène à sa première page : sans cela, le
// serveur répond « accès interdit » à qui raccourcit une adresse.
const DOCS = './src/content/docs';
const dossiers = (chemin) =>
  readdirSync(chemin, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const redirects = Object.fromEntries(
  dossiers(DOCS).flatMap((partie) =>
    dossiers(`${DOCS}/${partie}`).map((chap) => {
      const premiere = readdirSync(`${DOCS}/${partie}/${chap}`).filter((f) => f.endsWith('.mdx')).sort()[0];
      return [`/${partie}/${chap}`, `/${partie}/${chap}/${premiere.replace('.mdx', '')}/`];
    }),
  ),
);

const sidebar = [
  { label: 'Accueil', link: '/' },
  { label: 'Plan du cours', link: '/plan/' },
  {
    label: 'Aide-mémoire',
    items: [
      { label: 'Glossaire', link: '/glossaire/' },
      { label: 'Commandes de diagnostic', link: '/commandes/' },
      { label: 'Modèles à copier', link: '/modeles/' },
    ],
  },
  {
    label: 'I. Fondamentaux de la maintenance',
    items: [
      { slug: '01-fondamentaux' },
      chapitre('01-fondamentaux/01-introduction', '1. Introduction à la maintenance'),
      chapitre('01-fondamentaux/02-types-de-maintenance', '2. Types de maintenance'),
      chapitre('01-fondamentaux/03-organisation-et-documentation', '3. Organisation et documentation'),
      chapitre('01-fondamentaux/04-indicateurs-et-sla', '4. Indicateurs et engagements de service'),
    ],
  },
  {
    label: 'II. Opérations de maintenance',
    items: [
      { slug: '02-operations-de-maintenance' },
      chapitre('02-operations-de-maintenance/05-maintenance-preventive', '5. Maintenance préventive'),
      chapitre('02-operations-de-maintenance/06-maintenance-corrective', '6. Maintenance corrective'),
      chapitre('02-operations-de-maintenance/07-changements-et-configurations', '7. Changements et configurations'),
      chapitre('02-operations-de-maintenance/08-correctifs', '8. Gestion des correctifs'),
    ],
  },
  {
    label: 'III. Sauvegarde et continuité',
    items: [
      { slug: '03-sauvegarde-continuite' },
      chapitre('03-sauvegarde-continuite/09-strategies-de-sauvegarde', '9. Stratégies de sauvegarde'),
      chapitre('03-sauvegarde-continuite/10-objectifs-de-reprise', '10. Objectifs de reprise : RPO et RTO'),
      chapitre('03-sauvegarde-continuite/11-tests-de-restauration', '11. Tests de restauration'),
      chapitre('03-sauvegarde-continuite/12-plans-de-continuite-et-de-reprise', '12. Plans de continuité et de reprise'),
    ],
  },
  {
    label: 'IV. Supervision et journalisation',
    items: [
      { slug: '04-supervision-journalisation' },
      chapitre('04-supervision-journalisation/13-superviser', '13. Superviser : principes et métriques'),
      chapitre('04-supervision-journalisation/14-journalisation', '14. Journalisation : principes et cadre'),
      chapitre('04-supervision-journalisation/15-centraliser-journaux-et-traces', '15. Centraliser les journaux et les traces'),
      chapitre('04-supervision-journalisation/16-analyser-alerter-detecter', '16. Analyser, alerter, détecter'),
    ],
  },
  {
    label: 'V. Gestion des incidents',
    items: [
      { slug: '05-gestion-incidents' },
      chapitre('05-gestion-incidents/17-cycle-de-vie-incident', "17. Cycle de vie d'un incident"),
      chapitre('05-gestion-incidents/18-classification-priorisation', '18. Classification et priorisation'),
      chapitre('05-gestion-incidents/19-communication', "19. Communication pendant et après l'incident"),
      chapitre('05-gestion-incidents/20-retours-experience', "20. Retours d'expérience"),
    ],
  },
  {
    label: 'VI. Disponibilité et résilience',
    items: [
      { slug: '06-disponibilite-resilience' },
      chapitre('06-disponibilite-resilience/21-architectures-haute-disponibilite', '21. Architectures haute disponibilité'),
      chapitre('06-disponibilite-resilience/22-redondance-et-bascule', '22. Redondance et bascule'),
      chapitre('06-disponibilite-resilience/23-tests-de-resilience', '23. Tests de résilience'),
      chapitre('06-disponibilite-resilience/24-mesurer-la-disponibilite', '24. Mesurer la disponibilité'),
    ],
  },
  {
    label: 'VII. Conformité et accessibilité',
    items: [
      { slug: '07-conformite-accessibilite' },
      chapitre('07-conformite-accessibilite/25-rgpd-et-exploitation', '25. RGPD et exploitation du SI'),
      chapitre('07-conformite-accessibilite/26-accessibilite-numerique', '26. Accessibilité numérique'),
      chapitre('07-conformite-accessibilite/27-normes-certifications-reglementations', '27. Normes et réglementations'),
      chapitre('07-conformite-accessibilite/28-tracabilite-et-audit', '28. Traçabilité et audit'),
    ],
  },
  {
    label: 'VIII. Cas pratiques',
    items: [
      { slug: '08-cas-pratiques' },
      chapitre('08-cas-pratiques/29-pme-commerce-en-ligne', '29. Cas : une PME de commerce en ligne'),
      chapitre('08-cas-pratiques/30-editeur-saas-sante', '30. Cas : un éditeur SaaS dans la santé'),
      chapitre('08-cas-pratiques/31-banque-en-ligne', '31. Cas : une banque en ligne'),
      chapitre('08-cas-pratiques/32-exercices-de-synthese', '32. Exercices de synthèse'),
    ],
  },
];

export default defineConfig({
  site: siteUrl,
  redirects,
  integrations: [
    starlight({
      // Les longues lignes de code passent à la ligne : sur un écran étroit, rien n'est caché à droite.
      // Le texte brut (journaux, schémas, tableaux alignés) garde sa mise en forme et défile.
      expressiveCode: {
        defaultProps: {
          wrap: true,
          overridesByLang: { 'text,txt,console,plaintext': { wrap: false } },
        },
      },
      title: 'Maintenance et exploitation des SI',
      description:
        "Cours interactif : maintenir, superviser et faire vivre un système d'information en production",
      components: {
        Head: './src/components/overrides/Head.astro',
        ThemeSelect: './src/components/overrides/ThemeSelect.astro',
        Footer: './src/components/overrides/Footer.astro',
      },
      locales: {
        root: { label: 'Français', lang: 'fr' },
      },
      logo: { src: './src/assets/logo.svg', replacesTitle: false },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Rouages-du-net/MESI' }],
      sidebar,
      customCss: ['./src/assets/styles/custom.css'],
      editLink: { baseUrl: 'https://github.com/Rouages-du-net/MESI/edit/main/' },
      lastUpdated: true,
      pagination: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
    }),
    react(),
    diagrammesIntegration(),
  ],
});
