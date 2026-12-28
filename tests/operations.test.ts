import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BIENS_A_PROTEGER, CHAINE, CHANGEMENTS, CINQ_FAILLES, DEPLOIEMENTS, DISQUE_PLEIN, ELEMENTS, GESTES_DEPANNAGE, PANNES_CHAINE, PLAN_PME,
  PREVUS, QUESTIONS_SIGLES, RECHERCHE_INITIALE, VAGUES, agirDisque, arretes, chargePlan, conflits, couverture, delaiCorrection,
  deploiementVagues, exposition, indicateursDora, intervalleControle, libre, resolu, risque, saturation, serveursKnight, tester,
  testsNecessaires, touches, type Cran, type Recherche,
} from '../src/lib/operations.ts';

const arrondi = (x: number, d = 1) => Number(x.toFixed(d));

test('exercices des chapitres 5 à 8 : identifiants uniques', () => {
  for (const l of [BIENS_A_PROTEGER, GESTES_DEPANNAGE, CHANGEMENTS, QUESTIONS_SIGLES]) assert.equal(new Set(l.map((e) => e.id)).size, l.length);
});

test('contrôle périodique : seuil de 85 %, 1 point par jour', () => {
  assert.deepEqual(intervalleControle(85, 1, 7, 5), { pf: 15, reste: 8, suffisant: true });
  assert.equal(intervalleControle(85, 1, 7, 10).suffisant, false);
  assert.ok(intervalleControle(85, 1, 30, 1).reste < 0);
  // Abaisser le seuil à 80 % suffit pour un délai d'achat de 10 jours
  assert.equal(intervalleControle(80, 1, 7, 10).suffisant, true);
});

test('saturation : exemple de 500 Go et association', () => {
  const a = saturation(310, 355, 30, 500, 21)!;
  assert.equal(a.vitesse, 1.5);
  assert.equal(Math.round(a.reste), 97);
  const b = saturation(740, 800, 60, 1000, 35)!;
  assert.equal(b.reste, 200);
  assert.equal(b.commanderDans, 165);
  assert.equal(b.remplissageCommande, 96.5);
  assert.equal(saturation(355, 355, 30, 500, 21), null);
});

test('plan de la PME : 149 h, 21,3 jours, 2,7 jours de reste', () => {
  const c = chargePlan(PLAN_PME, 2);
  assert.equal(c.heures, 149);
  assert.equal(arrondi(c.jours), 21.3);
  assert.equal(arrondi(c.reste), 2.7);
  const moins = chargePlan(PLAN_PME.map((l) => (l.cle === 'audit' ? { ...l, fois: 1 } : l)), 2);
  assert.equal(c.heures - moins.heures, 21);
});

test('recherche par moitiés : 3 tests pour 8 maillons, quelle que soit la panne', () => {
  for (let panne = 0; panne < CHAINE.length; panne++) {
    let r: Recherche = RECHERCHE_INITIALE;
    while (r.min < r.max) r = tester(r, Math.floor((r.min + r.max) / 2), panne);
    assert.equal(r.min, panne);
    assert.equal(r.tests, 3);
  }
  assert.ok(PANNES_CHAINE.every((p) => p < CHAINE.length));
  assert.equal(testsNecessaires(8), 3);
  assert.equal(testsNecessaires(100), 7);
});

test('disque plein : supprimer ne libère rien, vider ou redémarrer oui', () => {
  assert.equal(libre(DISQUE_PLEIN), 0);
  const rm = agirDisque(DISQUE_PLEIN, 'rm');
  assert.equal(libre(rm), 0);
  assert.match(agirDisque(rm, 'lsof').sortie, /deleted/);
  assert.equal(libre(agirDisque(rm, 'vider')), 40);
  assert.equal(libre(agirDisque(rm, 'redemarrer')), 40);
  assert.equal(libre(agirDisque(DISQUE_PLEIN, 'redemarrer')), 0);
  assert.equal(resolu(agirDisque(rm, 'vider')), false);
  assert.equal(resolu(agirDisque(agirDisque(rm, 'vider'), 'info')), true);
});

test('grille de risque du livre', () => {
  assert.equal(risque(2, 0), 'Moyen');
  assert.equal(risque(1, 1), 'Moyen');
  assert.equal(risque(0, 2), 'Moyen');
  for (const p of [1, 2] as Cran[]) assert.equal(risque(2, p), 'Élevé');
});

test('analyse d’impact : touché ne veut pas dire arrêté', () => {
  assert.deepEqual(touches('Hôte hv-01').sort(), ['Application web', 'Back-office', 'Site marchand', 'VM bo-01', 'VM web-01']);
  assert.deepEqual(arretes('Hôte hv-01').sort(), ['Back-office', 'VM bo-01', 'VM web-01']);
  assert.deepEqual(arretes('Hôte hv-02').sort(), ['Application web', 'Back-office', 'Base commandes', 'Site marchand', 'VM db-01', 'VM web-02']);
  // La baie : tout sauf le prestataire de paiement
  assert.equal(arretes('Baie B1').length, ELEMENTS.length - 2);
});

test('indicateurs DORA de l’exemple', () => {
  assert.deepEqual(indicateursDora(DEPLOIEMENTS, 20), { parSemaine: 2.5, delaiMedian: 23, tauxEchec: 20, retablissementMedian: 82.5, tauxReprise: 20 });
});

test('calendrier : un conflit et un gel, puis plus rien', () => {
  assert.equal(conflits(PREVUS).length, 2);
  const mieux = PREVUS.map((p) => (p.id === 'hote' ? { ...p, jour: 9 } : p.id === 'bo' ? { ...p, jour: 16 } : p));
  assert.deepEqual(conflits(mieux), []);
});

test('Knight Capital : retirer le nouveau code aggrave', () => {
  const n = (a?: Parameters<typeof serveursKnight>[0]) => serveursKnight(a).filter((s) => s.emballe).length;
  assert.deepEqual([n(), n('retirer'), n('completer'), n('couper')], [1, 8, 0, 0]);
});

test('BOD 26-04 : les seize cas du tableau 1', () => {
  const attendu: Record<string, [number | null, boolean]> = {
    '1111': [3, true], '1110': [3, false], '1101': [3, true], '1100': [14, false],
    '1011': [3, false], '1010': [14, false], '1001': [14, false], '1000': [60, false],
    '0111': [3, true], '0110': [14, false], '0101': [14, false], '0100': [14, false],
    '0011': [60, false], '0010': [60, false], '0001': [null, false], '0000': [null, false],
  };
  for (const [k, [jours, traces]] of Object.entries(attendu)) {
    const [expose, kev, automatisable, total] = [...k].map((c) => c === '1');
    assert.deepEqual(delaiCorrection({ expose, kev, automatisable, total }), { jours, traces }, k);
  }
});

test('cinq failles : délais du corrigé', () => {
  assert.deepEqual(CINQ_FAILLES.map((f) => delaiCorrection(f).jours), [60, 3, 14, 14, null]);
});

test('exposition, vagues et couverture', () => {
  assert.equal(exposition(14, 14), 0);
  assert.equal(exposition(14, 39), 25);
  assert.equal(VAGUES.reduce((a, b) => a + b, 0), 500);
  assert.deepEqual(deploiementVagues(VAGUES, 24, 4), { touchees: 5, lancees: 1, fin: 72 });
  assert.equal(deploiementVagues(VAGUES, 2, 4).touchees, 50);
  assert.equal(deploiementVagues(VAGUES, 0, 4).touchees, 500);
  const c = couverture(196, 200, 250);
  assert.equal(c.affichee, 98);
  assert.equal(arrondi(c.reelle), 78.4);
  assert.equal(c.oubliees, 50);
});
