// Vérifie que chaque bloc ```mermaid d'un ou plusieurs fichiers Markdown se rend sans erreur.
// Usage : node scripts/verifier-mermaid.mjs chemin/vers/partie.md [...]
// Sert à relire les diagrammes du livre avant de les reprendre dans le cours.
import { readFile } from 'node:fs/promises';
import { fermerNavigateur, rendreDiagramme } from '../src/lib/diagrammes.mjs';

let erreurs = 0;
let total = 0;
for (const fichier of process.argv.slice(2)) {
  const texte = await readFile(fichier, 'utf8');
  const blocs = [...texte.matchAll(/^```mermaid\n([\s\S]*?)^```/gm)];
  for (const bloc of blocs) {
    total++;
    const ligne = texte.slice(0, bloc.index).split('\n').length;
    try {
      await rendreDiagramme(bloc[1]);
    } catch (e) {
      erreurs++;
      console.error(`✗ ${fichier}:${ligne}\n  ${String(e.message).split('\n').slice(-1)[0]}`);
    }
  }
}
await fermerNavigateur();
console.log(`${total - erreurs}/${total} diagrammes valides`);
process.exit(erreurs ? 1 : 0);
