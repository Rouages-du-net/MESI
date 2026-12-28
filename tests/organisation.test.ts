import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BESOINS_DOC, CONTOURNEMENTS, DUREES_MOIS, MARS, MESSAGES, PARTAGE, RACI_A_CORRIGER, SAVOIRS, PERSONNES,
  defautsRaci, disponibiliteMois, effectifPresence, etatRevue, mediane, moyenne, orphelins, penalite, rapportJuin,
} from '../src/lib/organisation.ts';

const arrondi = (x: number, d = 2) => Number(x.toFixed(d));

test('exercices des chapitres 3 et 4 : identifiants uniques', () => {
  for (const l of [BESOINS_DOC, CONTOURNEMENTS, MESSAGES]) assert.equal(new Set(l.map((e) => e.id)).size, l.length);
});

test('RACI : trois lignes défectueuses sur quatre', () => {
  assert.deepEqual(RACI_A_CORRIGER.map((l) => defautsRaci(l).length), [0, 2, 2, 1]);
  assert.deepEqual(defautsRaci({ activite: 'x', roles: ['A', 'R', '', '', ''] }), []);
});

test('facteur d’autobus : l’absence de Karim laisse deux services sans personne', () => {
  assert.deepEqual(orphelins([]), []);
  assert.deepEqual(orphelins(['Karim']), ['Sauvegardes', 'Pare-feu']);
  assert.deepEqual(orphelins(['Karim', 'Nadia']), ['Base de données', 'Sauvegardes', 'Pare-feu']);
  assert.equal(orphelins(PERSONNES).length, SAVOIRS.length);
});

test('partage : les comptes restent toujours à votre charge', () => {
  const comptes = PARTAGE.find((p) => p.tache.startsWith('Comptes'))!;
  assert.ok(Object.values(comptes.qui).every((q) => q === 'vous'));
});

test('présence continue : 5,5 personnes, donc 6', () => {
  const h = { heuresParJour: 24, joursParSemaine: 7, postes: 1, heuresAn: 1607, absencesPct: 0 };
  const e = effectifPresence(h);
  assert.equal(e.aCouvrir, 8760);
  assert.equal(arrondi(e.exact, 1), 5.5);
  assert.equal(e.personnes, 6);
  assert.equal(effectifPresence({ ...h, absencesPct: 10 }).personnes, 7);
  // Accueil de 8 h à 20 h, du lundi au vendredi
  assert.equal(effectifPresence({ ...h, heuresParJour: 12, joursParSemaine: 5, absencesPct: 10 }).personnes, 3);
});

test('revue des fiches', () => {
  assert.equal(etatRevue(30, 90), 'a-jour');
  assert.equal(etatRevue(80, 90), 'bientot');
  assert.equal(etatRevue(91, 90), 'depassee');
});

test('pénalités : bornes de la grille', () => {
  assert.equal(penalite(99.9, 4000).montant, 0);
  assert.equal(penalite(99.89, 4000).montant, 400);
  assert.equal(penalite(99.33, 4000).montant, 800);
  assert.equal(penalite(98, 4000).montant, 1200);
});

test('mars : 99,33 %, ou 99,66 % si la mise à jour est exclue', () => {
  const tout = disponibiliteMois(MARS, 31, false);
  assert.equal(tout.arret, 300);
  assert.equal(arrondi(tout.pct), 99.33);
  const exclu = disponibiliteMois(MARS, 31, true);
  assert.equal(exclu.arret, 150);
  assert.equal(arrondi(exclu.pct), 99.66);
  assert.equal(arrondi(31 * 1440 * 0.005, 1), 223.2);
  assert.equal(arrondi(365 * 24 * 0.005, 1), 43.8);
});

test('moyenne et médiane', () => {
  assert.equal(moyenne(DUREES_MOIS), 76.25);
  assert.equal(mediane(DUREES_MOIS), 19);
  assert.equal(mediane([3, 1, 2]), 2);
});

test('rapport de mars : 58 minutes, 99,87 %, 74 % de marge', () => {
  assert.equal(arrondi((100 * (44640 - 58)) / 44640), 99.87);
  assert.equal(Math.round((100 * 165) / 223), 74);
});

test('juin : 291,6 minutes, engagement non tenu', () => {
  const j = rapportJuin();
  assert.equal(arrondi(j.reconnu, 1), 21.6);
  assert.equal(arrondi(j.reel, 1), 291.6);
  assert.equal(arrondi(j.pct, 3), 99.325);
  assert.equal(j.autorise, 216);
  assert.equal(penalite(j.pct, 4000).montant, 800);
});
