// Convertit le glossaire du livre (annexe A) en src/data/glossaire.json, que la page /glossaire/ affiche.
// Usage : node scripts/importer-glossaire.mjs <dépôt du livre>
// Le glossaire se corrige dans le livre, puis on relance ce script : le JSON n'est jamais modifié à la main.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const livre = process.argv[2];
if (!livre) {
  console.error('Usage : node scripts/importer-glossaire.mjs <dépôt du livre>');
  process.exit(2);
}
const texte = readFileSync(path.join(livre, 'parties/annexe-a-glossaire.md'), 'utf8');
const entrees = [];
for (const ligne of texte.split('\n').filter((l) => l.startsWith('- '))) {
  const m = /^- \*\*(.+?)\*\*(.*?) : (.+?) → ch\. (\d+(?:, \d+)*)$/.exec(ligne);
  if (!m) throw new Error(`Entrée illisible : ${ligne}`);
  entrees.push({ terme: m[1], precision: m[2].trim(), definition: m[3], chapitres: m[4].split(', ').map(Number) });
}
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/glossaire.json', `${JSON.stringify(entrees, null, 2)}\n`);
console.log(`${entrees.length} entrées`);
