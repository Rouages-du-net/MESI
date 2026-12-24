// Rendu des diagrammes Mermaid au moment du build.
//
// Le composant <Diagramme> appelle rendreDiagramme(code) : Mermaid est exécuté dans un Chromium sans
// interface (Playwright), une fois en thème clair et une fois en thème sombre. La page reçoit deux SVG
// statiques : aucun JavaScript Mermaid n'est envoyé au navigateur des lecteurs.
//
// - Cache : node_modules/.cache/mesi-diagrammes/, clé = empreinte du code, du thème et de la version
//   de Mermaid. Un build sans changement de diagramme ne lance pas Chromium.
// - Erreur de syntaxe : le build échoue avec le début du diagramme fautif.
// - Police : on mesure le texte avec une police large (DejaVu Sans, puis Verdana) ; dans un navigateur
//   qui ne l'a pas, la police de repli est plus étroite et les libellés tiennent toujours dans leur cadre.
// - Variable PW_CHROMIUM : chemin d'un Chromium déjà installé (facultatif).

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const MERMAID = require.resolve('mermaid/dist/mermaid.min.js');
const VERSION_MERMAID = require('mermaid/package.json').version;
const VERSION_RENDU = 2; // à incrémenter si les options ci-dessous changent
const CACHE = path.resolve('node_modules/.cache/mesi-diagrammes'); // pas import.meta.url : pendant le build, il pointe dans dist/

const POLICE = '"DejaVu Sans", Verdana, Arial, sans-serif';
const THEMES = { clair: 'default', sombre: 'dark' };
// Réglages par thème : en sombre, fond des libellés de flèches assez foncé pour un contraste AA.
const VARIABLES = {
  default: {},
  dark: { edgeLabelBackground: '#1f2937', textColor: '#e5e7eb' },
};

let navigateur = null;
let page = null;
let file = Promise.resolve();

async function obtenirPage() {
  if (page) return page;
  const { chromium } = await import('playwright');
  navigateur = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  );
  page = await navigateur.newPage();
  await page.setContent('<!doctype html><html><body><div id="zone"></div></body></html>');
  await page.addScriptTag({ path: MERMAID });
  return page;
}

async function rendreUnTheme(code, theme, id) {
  const p = await obtenirPage();
  return p.evaluate(
    async ({ code, theme, id, police, variables }) => {
      // eslint-disable-next-line no-undef
      mermaid.initialize({
        startOnLoad: false,
        theme,
        securityLevel: 'strict',
        fontFamily: police,
        themeVariables: { fontFamily: police, ...variables },
      });
      try {
        // eslint-disable-next-line no-undef
        const { svg } = await mermaid.render(id, code, document.getElementById('zone'));
        return { svg };
      } catch (e) {
        return { erreur: String(e?.message ?? e) };
      }
    },
    { code, theme, id, police: POLICE, variables: VARIABLES[theme] },
  );
}

/**
 * Rend un diagramme Mermaid en deux SVG (thème clair et sombre).
 * @param {string} code source Mermaid
 * @returns {Promise<{ clair: string, sombre: string, empreinte: string }>}
 */
export function rendreDiagramme(code) {
  const source = code.replace(/^\n+|\s+$/g, '');
  const empreinte = createHash('sha256')
    .update(`${VERSION_MERMAID}\0${VERSION_RENDU}\0${source}`)
    .digest('hex')
    .slice(0, 12);
  const resultat = file.then(async () => {
    const chemin = path.join(CACHE, `${empreinte}.json`);
    try {
      return JSON.parse(await readFile(chemin, 'utf8'));
    } catch {
      // pas encore en cache
    }
    const sortie = { empreinte };
    for (const [nom, theme] of Object.entries(THEMES)) {
      const r = await rendreUnTheme(source, theme, `diagramme-${empreinte}-${nom}`);
      if (r.erreur) {
        const extrait = source.split('\n').slice(0, 3).join('\n');
        throw new Error(`Diagramme Mermaid invalide :\n${extrait}\n…\n${r.erreur}`);
      }
      sortie[nom] = r.svg;
    }
    await mkdir(CACHE, { recursive: true });
    await writeFile(chemin, JSON.stringify(sortie));
    return sortie;
  });
  // une erreur ne doit pas bloquer les diagrammes suivants
  file = resultat.catch(() => {});
  return resultat;
}

/** Ferme Chromium s'il a été lancé (fin du build ou arrêt du serveur de développement). */
export async function fermerNavigateur() {
  await file;
  if (navigateur) await navigateur.close();
  navigateur = null;
  page = null;
}

/** Intégration Astro : ferme Chromium à la fin du build. */
export function diagrammesIntegration() {
  return {
    name: 'mesi:diagrammes',
    hooks: {
      'astro:build:done': fermerNavigateur,
      'astro:server:done': fermerNavigateur,
    },
  };
}
