// Audit d'accessibilité (axe, WCAG 2.2 A et AA) de toutes les pages du build, thèmes clair et sombre.
// Usage : npm run build && npm run check:a11y
//         npm run check:a11y -- /02-operations  (seulement les pages dont le chemin commence ainsi)
// Lance un serveur statique sur dist/ ; chaque page est parcourue jusqu'en bas pour activer
// les composants interactifs (client:visible) avant l'audit.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };

async function pages(dir = DIST, prefixe = '/') {
  const sortie = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !e.name.startsWith('_') && e.name !== 'pagefind') sortie.push(...(await pages(join(dir, e.name), `${prefixe}${e.name}/`)));
    else if (e.name === 'index.html') {
      // Les redirections (dossiers de chapitre) ne sont pas des pages à auditer
      const html = await readFile(join(dir, e.name), 'utf8');
      if (!html.includes('http-equiv="refresh"')) sortie.push(prefixe);
    }
  }
  return sortie;
}

const serveur = createServer(async (req, res) => {
  let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (chemin.endsWith('/')) chemin += 'index.html';
  try {
    const corps = await readFile(join(DIST, chemin));
    res.writeHead(200, { 'content-type': TYPES[extname(chemin)] ?? 'application/octet-stream' });
    res.end(corps);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const base = `http://localhost:${serveur.address().port}`;

const prefixes = process.argv.slice(2);
const liste = (await pages()).filter((p) => !prefixes.length || prefixes.some((x) => p.startsWith(x))).sort();
if (!liste.length) {
  console.error('Aucune page à auditer : vérifiez le préfixe, et que le build est fait.');
  process.exit(1);
}
const navigateur = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
let violations = 0;
// Plusieurs onglets à la fois (variable PW_CONCURRENCE), un contexte par onglet
const ONGLETS = Number(process.env.PW_CONCURRENCE) || Math.min(4, availableParallelism());
const file = ['light', 'dark'].flatMap((theme) => liste.map((p) => ({ theme, p })));

async function auditer() {
  const contextes = {};
  for (let tache = file.shift(); tache; tache = file.shift()) {
    const { theme, p } = tache;
    if (!contextes[theme]) {
      contextes[theme] = await navigateur.newContext();
      await contextes[theme].addInitScript((t) => localStorage.setItem('starlight-theme', t), theme);
    }
    const page = await contextes[theme].newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 25));
      }
    });
    await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of r.violations) {
      console.error(`✗ [${theme}] ${p} ${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
    }
    for (const e of erreurs) console.error(`✗ [${theme}] ${p} erreur JavaScript : ${e}`);
    violations += r.violations.length + erreurs.length;
    await page.close();
  }
}
await Promise.all(Array.from({ length: ONGLETS }, auditer));
await navigateur.close();
serveur.close();
console.log(`${liste.length} pages × 2 thèmes : ${violations ? `${violations} problème(s)` : 'aucune violation'}`);
process.exit(violations ? 1 : 0);
