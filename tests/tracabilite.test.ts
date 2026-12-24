import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAUTS_TRACE, ELEMENTS_TRACE, JOURNAL_ADMIN, JOURNAUX_DECALES, RAPPORT as R, SITUATIONS_AUDIT, SITUATIONS_PAREFEU, budgetMin, chainer, chronologie,
  controleNaif, controleStrict, disponibilitePct, heure, moisEcoule, moisPiege, verifierAncre, verifierChaine,
} from '../src/lib/tracabilite.ts';
import { lireDate } from '../src/lib/rgpd.ts';

test('exercices : identifiants uniques', () => {
  for (const l of [ELEMENTS_TRACE, DEFAUTS_TRACE, SITUATIONS_AUDIT]) assert.equal(new Set(l.map((e) => e.id)).size, l.length);
});

test('horloges : la correction change l’ordre des événements', () => {
  const ordre = (c: boolean) => chronologie(JOURNAUX_DECALES, c).map((e) => e.machine);
  assert.deepEqual(ordre(false), ['bastion', 'srv-web-01', 'application', 'srv-bdd-01']);
  assert.deepEqual(ordre(true), ['bastion', 'srv-bdd-01', 'application', 'srv-web-01']);
  assert.deepEqual(chronologie(JOURNAUX_DECALES, true).map((e) => heure(e.t)), ['14:02:25', '14:03:50', '14:04:05', '14:04:35']);
});

test('chaînage : mêmes empreintes que chaine.py, dans le livre', async () => {
  const c = await chainer(JOURNAL_ADMIN);
  assert.equal(c[3], 'a07a1c2e6c28b9d9d25e80539ebb1ceb0fd99dbab7e315ec46871b725480b33d');
  const sans3 = JOURNAL_ADMIN.filter((_, i) => i !== 2);
  const c3 = await chainer(sans3);
  assert.equal(c3[2], 'a8c80916b0e4ed6af6776a75f0f14fcf8d64c1be46dc1351516ae5d5c213a1a7');
  assert.match(verifierChaine(c, c3).message, /ligne 3 /);
  // Chaîne recalculée par le fraudeur : seule l'ancre révèle la suppression.
  assert.ok(verifierChaine(c3, c3).ok);
  const ancre = { n: 4, empreinte: c[3] };
  assert.equal(verifierAncre(ancre, c3).ok, false);
  // Un ajout normal reste conforme à l'ancre.
  assert.ok(verifierAncre(ancre, await chainer([...JOURNAL_ADMIN, 'suite'])).ok);
  // Sans rescellement, un ajout ou une coupure en fin de fichier se voit à la longueur.
  assert.match(verifierChaine(c, c.slice(0, 3)).message, /4 lignes scellées, 3 présentes/);
});

test('pare-feu : le contrôle naïf ment, le contrôle strict non', () => {
  assert.deepEqual(SITUATIONS_PAREFEU.map((s) => controleNaif(s.sortie)), ['CONFORME', 'CONFORME', 'NON CONFORME']);
  assert.deepEqual(SITUATIONS_PAREFEU.map((s) => controleStrict(s.sortie)), ['CONFORME', 'NON CONFORME', 'INDÉTERMINÉ']);
});

test('période de collecte et piège de la fin de mois', () => {
  const cas = { '2026-12-01': '2026-11', '2027-01-01': '2026-12', '2027-03-31': '2027-02', '2028-03-01': '2028-02' };
  for (const [jour, mois] of Object.entries(cas)) assert.equal(moisEcoule(lireDate(jour)), mois);
  assert.equal(moisPiege(lireDate('2027-03-31')), '2027-03');
  assert.equal(moisPiege(lireDate('2026-12-01')), '2026-11');
});

test('rapport mensuel : les chiffres se recoupent', () => {
  assert.equal(R.jours * 1440, 43_200);
  assert.equal(disponibilitePct(R.indispoMin, R.jours).toFixed(2), '99.94');
  assert.equal(budgetMin(R.objectif, R.jours).toFixed(1), '43.2');
  assert.equal(Math.round((100 * R.indispoMin) / budgetMin(R.objectif, R.jours)), 65);
  assert.equal(((100 * R.sauvegardesOk) / R.sauvegardes).toFixed(1), '96.7');
  assert.equal(R.serveurs * R.controles - R.nonConformes, 71);
  // Exercice de la page 8 : 62 min en décembre (31 jours)
  assert.equal(disponibilitePct(62, 31).toFixed(2), '99.86');
  assert.equal(budgetMin(99.9, 31).toFixed(1), '44.6');
});

test('exercice : 11 minutes d’avance', () => {
  assert.equal(heure(23 * 3600 + 20 * 60 - 11 * 60), '23:09:00');
});
