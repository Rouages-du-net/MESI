import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARRET_BOUTIQUE, EN_LIGNE, HUIT_INTERVENTIONS, INTERVENTIONS_BIEN, INTERVENTIONS_LOGICIEL, MOIS_EQUIPE, SERVEUR_OUBLIE, SITUATIONS_MOTS, SUR_SERVEUR, TACHES,
  chargeRecurrente, classer, coutArret, coutComplet, heuresEquilibre, renouvellementsParAn, repartition, survenus,
} from '../src/lib/introduction.ts';

test('exercices des chapitres 1 et 2 : identifiants uniques', () => {
  for (const l of [TACHES, SITUATIONS_MOTS, INTERVENTIONS_BIEN, INTERVENTIONS_LOGICIEL, HUIT_INTERVENTIONS]) assert.equal(new Set(l.map((e) => e.id)).size, l.length);
});

test('serveur oublié : les événements arrivent dans l’ordre', () => {
  assert.deepEqual(SERVEUR_OUBLIE.map((e) => e.mois), [...SERVEUR_OUBLIE.map((e) => e.mois)].sort((a, b) => a - b));
  assert.equal(survenus(0).length, 0);
  assert.equal(survenus(12).length, 3);
  assert.equal(survenus(60).length, SERVEUR_OUBLIE.length);
});

test('certificats : renouvellements par an', () => {
  assert.equal(Math.round(renouvellementsParAn(47, 0)), 8);
  assert.equal(Math.round(renouvellementsParAn(47, 17)), 12);
  assert.equal(renouvellementsParAn(47, 60), Infinity);
});

test('coût d’un arrêt : exemples du livre', () => {
  const c = coutArret(ARRET_BOUTIQUE);
  assert.deepEqual([c.ventesPrevues, c.ventesPerdues, c.marge, c.salaires, c.total], [40_000, 30_000, 9_000, 600, 9_870]);
  const nuit = coutArret({ ...ARRET_BOUTIQUE, intensite: 0.1, personnes: 0, rattrapage: 0 });
  assert.equal(Math.round(nuit.total), 450);
});

test('coût complet : 19 500 € et 18 000 € sur cinq ans, équilibre à 3,5 h par mois', () => {
  assert.deepEqual(coutComplet(SUR_SERVEUR, 5, 50), { temps: 12_000, total: 19_500 });
  assert.equal(coutComplet(EN_LIGNE, 5, 50).total, 18_000);
  assert.equal(coutComplet({ ...SUR_SERVEUR, heuresMois: 2 }, 5, 50).total, 13_500);
  assert.equal(heuresEquilibre(5, 50), 3.5);
});

test('récurrent : les projets finissent par bloquer l’équipe', () => {
  const l = chargeRecurrente({ capacite: 1200, depart: 600, parProjet: 60, effortProjet: 200, trimestres: 8 });
  assert.deepEqual(l.map((x) => x.projets), [3, 2, 1, 1, 0, 0, 0, 0]);
  assert.equal(l[4].recurrent, 1020);
});

test('cabinet : disque plein en 6 mois, journée d’arrêt à 2 688 €', () => {
  assert.equal((100 - 91) / 1.5, 6);
  assert.equal(Math.round(12 * 0.8 * 40 * 7), 2688);
  assert.equal(Math.round((250 * 12 * 10) / 2688) / 10, 1.1);
});

test('classer une intervention', () => {
  assert.equal(classer({}), null);
  assert.equal(classer({ panne: true }), null);
  assert.match(classer({ panne: true, provisoire: true })!.type, /dépannage/);
  assert.match(classer({ panne: true, provisoire: false })!.type, /réparation/);
  assert.equal(classer({ panne: false, raison: 'environnement' })!.type, 'Adaptative');
});

test('répartition du mois : 420 heures, 40 % non planifié', () => {
  const r = repartition(MOIS_EQUIPE);
  assert.equal(r.total, 420);
  assert.deepEqual(r.parts.map((p) => p.pct), [40, 10, 15, 15, 20]);
});
