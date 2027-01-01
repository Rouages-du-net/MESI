// Importe les annexes du livre : glossaire (src/data/glossaire.json), commandes de diagnostic et modèles
// (pages commandes.md et modeles.md, fichiers de public/modeles/).
// Usage : node scripts/importer-annexes.mjs <dépôt du livre>
// Ces fichiers ne se modifient pas à la main : on corrige le livre, puis on relance ce script.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const livre = process.argv[2];
if (!livre) {
  console.error('Usage : node scripts/importer-annexes.mjs <dépôt du livre>');
  process.exit(2);
}
const DEPOT = 'https://github.com/FF-enseignement/Maintenance-et-Exploitation-des-Systemes-d-Information';
const DOCS = 'src/content/docs';
const lire = (f) => readFileSync(path.join(livre, 'parties', f), 'utf8');

// --- Glossaire
const entrees = [];
for (const ligne of lire('annexe-a-glossaire.md').split('\n').filter((l) => l.startsWith('- '))) {
  const m = /^- \*\*(.+?)\*\*(.*?) : (.+?) → ch\. (\d+(?:, \d+)*)$/.exec(ligne);
  if (!m) throw new Error(`Entrée illisible : ${ligne}`);
  entrees.push({ terme: m[1], precision: m[2].trim(), definition: m[3], chapitres: m[4].split(', ').map(Number) });
}
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/glossaire.json', `${JSON.stringify(entrees, null, 2)}\n`);

// --- Première page de chaque chapitre
const sousDossiers = (d) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const pages = {};
for (const partie of sousDossiers(DOCS)) {
  for (const chap of sousDossiers(`${DOCS}/${partie}`)) {
    const premiere = readdirSync(`${DOCS}/${partie}/${chap}`).filter((f) => f.endsWith('.mdx')).sort()[0];
    pages[Number(chap.slice(0, 2))] = `/${partie}/${chap}/${premiere.replace('.mdx', '')}/`;
  }
}
const lien = (texte, n) => {
  if (!pages[n]) throw new Error(`Chapitre ${n} introuvable`);
  return `[${texte}](${pages[n]})`;
};

/** Corps d'une annexe : sans titre ni numéros de section, titres remontés d'un niveau, chapitres en liens. */
function corps(fichier) {
  return lire(fichier)
    .replace(/^## ANNEXE .*\n+/m, '')
    .replace(/\n---\n+\*\*FIN DU LIVRE\*\*\s*$/, '\n')
    .replace(/^### [A-Z]\.\d+ /gm, '## ')
    .replace(
      /\b([Cc]hapitres?) (\d+)(?: (et|à) (\d+))?/g,
      (_, mot, a, liaison, b) => lien(`${mot} ${a}`, a) + (b ? ` ${liaison} ${lien(b, b)}` : ''),
    )
    .trim();
}

function ecrirePage(nom, source, titre, description, texte) {
  const entete = ['---', `title: ${JSON.stringify(titre)}`, `description: ${JSON.stringify(description)}`, `editUrl: ${DEPOT}/edit/main/parties/${source}`, '---'];
  const avis = `<!-- Page importée du livre par scripts/importer-annexes.mjs : à corriger dans le livre (parties/${source}). -->`;
  writeFileSync(`${DOCS}/${nom}.md`, `${entete.join('\n')}\n\n${avis}\n\n${texte}\n`);
}

// --- Commandes de diagnostic
ecrirePage(
  'commandes', 'annexe-b-commandes.md', 'Commandes de diagnostic',
  'Treize situations courantes sur un serveur Linux : les commandes, ce qu’il faut regarder et le piège à éviter.',
  // Colonne étroite : le commentaire de fin de ligne passe au-dessus de sa commande
  corps('annexe-b-commandes.md').replace(/^(\S.*?) {2,}# (.+)$/gm, '# $2\n$1'),
);

// --- Modèles : copiés sur le site, proposés en téléchargement et en lecture
rmSync('public/modeles', { recursive: true, force: true });
mkdirSync('public/modeles', { recursive: true });
const modeles = readdirSync(path.join(livre, 'modeles')).filter((f) => f.endsWith('.md'));
copyFileSync(path.join(livre, 'modeles/LICENSE'), 'public/modeles/LICENSE.txt');
for (const f of modeles) copyFileSync(path.join(livre, 'modeles', f), `public/modeles/${f}`);
const index = corps('annexe-c-modeles.md').replace(
  /\[([^\]]+)\]\((https:[^)]+\/modeles\/([\w-]+\.md))\)/g,
  (_, nom, url, f) => {
    if (!modeles.includes(f)) throw new Error(`Modèle absent : ${f}`);
    return `**${nom}**<br><a href="/modeles/${f}" download aria-label="Télécharger : ${nom}">Télécharger</a> · <a href="${url}" aria-label="Lire : ${nom}">Lire</a>`;
  },
);
ecrirePage(
  'modeles', 'annexe-c-modeles.md', 'Modèles à copier',
  'Runbook, ticket d’incident, retour d’expérience, plan de reprise… Treize documents vides, prêts à remplir.',
  index,
);
console.log(`${entrees.length} termes, ${modeles.length} modèles`);
