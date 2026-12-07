// Audit d'accessibilité (axe, WCAG 2.2 A et AA) de toutes les pages du build, thèmes clair et sombre.
// Usage : npm run build && npm run check:a11y
// Lance un serveur statique sur dist/ ; chaque page est parcourue jusqu'en bas pour activer
// les composants interactifs (client:visible) avant l'audit.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };

async function pages(dir = DIST, prefixe = '/') {
  const sortie = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !e.name.startsWith('_') && e.name !== 'pagefind') sortie.push(...(await pages(join(dir, e.name), `${prefixe}${e.name}/`)));
    else if (e.name === 'index.html') sortie.push(prefixe);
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

const liste = (await pages()).sort();
const navigateur = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
let violations = 0;
for (const theme of ['light', 'dark']) {
  const contexte = await navigateur.newContext();
  await contexte.addInitScript((t) => localStorage.setItem('starlight-theme', t), theme);
  const page = await contexte.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  for (const p of liste) {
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
      violations++;
      console.error(`✗ [${theme}] ${p} ${v.id} (${v.nodes.length}) : ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
    }
  }
  for (const e of erreurs) console.error(`✗ [${theme}] erreur JavaScript : ${e}`);
  violations += erreurs.length;
  await contexte.close();
}
await navigateur.close();
serveur.close();
console.log(`${liste.length} pages × 2 thèmes : ${violations ? `${violations} problème(s)` : 'aucune violation'}`);
process.exit(violations ? 1 : 0);
