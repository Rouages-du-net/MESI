// Vérifie les formules et chaque valeur chiffrée citée dans les pages du chapitre 22.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanRaid,
  coupureToleree,
  dureeReconstructionH,
  etapesBascule,
  issuePartition,
  majorite,
  pannesSupportees,
  probaPanneDisquePendant,
  probaUre,
  requetesEnErreur,
  totalS,
} from '../src/lib/redondance.ts';
import { utilisationApresPerte } from '../src/lib/dispo.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('page 1 : surcoûts N+1, N+2, 2N, 2N+1 pour N = 3', () => {
  const n = 3;
  const surcout = (total: number) => Math.round(((total - n) / n) * 100);
  assert.deepEqual([n + 1, n + 2, 2 * n, 2 * n + 1].map(surcout), [33, 67, 100, 133]);
});

test('page 1 : N+1 dimensionné sur N, 75 % puis 100 % après une panne', () => {
  proche(utilisationApresPerte(4, 1, 3, 0), 0.75);
  proche(utilisationApresPerte(4, 1, 3, 1), 1);
});

test('page 1 : 10 serveurs de 600 W sur un seul chemin = 6 kW', () => {
  assert.equal((10 * 600) / 1000, 6);
});

test('bilanRaid : capacité, pannes et volume à relire', () => {
  assert.equal(bilanRaid('0', 4, 12).pannesGaranties, 0);
  assert.equal(bilanRaid('0', 4, 12).capaciteUtile, 48);
  const r1 = bilanRaid('1', 3, 12);
  assert.deepEqual([r1.capaciteUtile, r1.pannesGaranties, r1.aRelirePourReconstruire], [12, 2, 12]);
  const r5 = bilanRaid('5', 4, 12);
  assert.deepEqual([r5.capaciteUtile, r5.pannesGaranties, r5.aRelirePourReconstruire], [36, 1, 36]);
  const r6 = bilanRaid('6', 6, 8);
  assert.deepEqual([r6.capaciteUtile, r6.pannesGaranties], [32, 2]); // exercice page 2
  const r10 = bilanRaid('10', 8, 2);
  assert.deepEqual([r10.capaciteUtile, r10.pannesGaranties, r10.pannesAuMieux], [8, 1, 4]);
  assert.equal(bilanRaid('6', 8, 2).capaciteUtile, 12); // quiz page 2
});

test('bilanRaid : configurations invalides', () => {
  assert.equal(bilanRaid('5', 2, 1).valide, false);
  assert.equal(bilanRaid('6', 3, 1).valide, false);
  assert.equal(bilanRaid('10', 5, 1).valide, false);
  assert.equal(bilanRaid('10', 4, 1).valide, true);
});

test('durée de reconstruction', () => {
  proche(dureeReconstructionH(12, 100), 33.333, 1e-3);
  proche(dureeReconstructionH(12, 50), 66.667, 1e-3);
  proche(dureeReconstructionH(8, 150), 14.8, 0.05); // exercice page 2
});

test('probabilité d\'erreur de lecture (URE) pendant la relecture', () => {
  proche(probaUre(12), 0.6171, 1e-4);
  proche(probaUre(36), 0.9439, 1e-4); // « dépasse 90 % » page 2
  proche(probaUre(36, 1e15), 0.2502, 1e-4);
  assert.equal(probaUre(0), 0);
});

test('probabilité d\'une autre panne de disque pendant la reconstruction', () => {
  proche(probaPanneDisquePendant(3, 100 / 3, 0.015), 0.000172, 1e-6);
  proche(probaPanneDisquePendant(3, 200 / 3, 0.015), 0.000345, 1e-6);
  assert.equal(probaPanneDisquePendant(0, 10, 0.015), 0);
});

test('chronologie de bascule : préréglages de l\'outil et de la page 3', () => {
  assert.equal(totalS(etapesBascule({ intervalleS: 1, seuil: 3, delaiVerificationS: 0, promotionS: 0, redirectionS: 1 })), 4);
  const livre = etapesBascule({ intervalleS: 5, seuil: 3, delaiVerificationS: 3, promotionS: 3, redirectionS: 60 });
  assert.equal(livre[0].secondes, 18);
  assert.equal(totalS(livre), 81); // « plus de 80 s »
  assert.equal(totalS(etapesBascule({ intervalleS: 1, seuil: 1, delaiVerificationS: 1, promotionS: 10, redirectionS: 1 })), 13);
});

test('coupure tolérée sans bascule', () => {
  assert.equal(coupureToleree(2, 4), 6); // exercice page 3
  assert.equal(coupureToleree(1, 1), 0);
  assert.equal(coupureToleree(5, 3), 10);
});

test('majorité et pannes supportées (tableau page 3)', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7].map(majorite), [2, 2, 3, 3, 4, 4]);
  assert.deepEqual([2, 3, 4, 5, 6, 7].map(pannesSupportees), [0, 1, 1, 2, 2, 3]);
});

test('partition : deux nœuds sans témoin, split-brain sans quorum', () => {
  const r = issuePartition([{ nom: 'A', noeuds: 1 }, { nom: 'B', noeuds: 1 }]);
  assert.deepEqual(r.actifsAvecQuorum, []);
  assert.deepEqual(r.actifsSansQuorum, ['A', 'B']);
});

test('partition : témoin du côté A', () => {
  const r = issuePartition([{ nom: 'A', noeuds: 1, temoin: true }, { nom: 'B', noeuds: 1 }], true);
  assert.deepEqual(r.votes, [2, 1]);
  assert.deepEqual(r.actifsAvecQuorum, ['A']);
});

test('partition : témoin isolé, salle A éteinte, 2+2 et 2+1', () => {
  const isole = issuePartition([{ nom: 'A', noeuds: 1 }, { nom: 'B', noeuds: 1 }], true);
  assert.deepEqual(isole.actifsAvecQuorum, []);
  // Quiz page 3 : la salle A (avec le témoin) perd son électricité, B reste seul
  const panneA = issuePartition([{ nom: 'A', noeuds: 0 }, { nom: 'B', noeuds: 1 }], true);
  assert.equal(majorite(3), 2);
  assert.deepEqual(panneA.actifsAvecQuorum, []);
  assert.deepEqual(issuePartition([{ nom: 'A', noeuds: 2 }, { nom: 'B', noeuds: 2 }]).actifsAvecQuorum, []);
  assert.deepEqual(issuePartition([{ nom: 'A', noeuds: 2 }, { nom: 'B', noeuds: 1 }]).actifsAvecQuorum, ['A']);
});

test('requêtes en erreur : canari contre bleu-vert (page 4)', () => {
  proche(requetesEnErreur(2000, 0.05, 10, 0.2), 12000, 1e-6);
  proche(requetesEnErreur(2000, 1, 2, 0.2), 48000, 1e-6);
});
