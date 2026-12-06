// Vérifie les formules et chaque valeur chiffrée citée dans les pages du chapitre 24.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  budgetMinutes,
  budgetRestantDepuisDispo,
  budgetRestantPct,
  composition,
  disponibilite,
  disponibiliteDepuisMtbfMttr,
  disponibiliteParEvenements,
  formatDuree,
  heuresAvantEpuisement,
  indisponibiliteAutoriseeMinutes,
  lireNombre,
  minutesConsommees,
  mtbf,
  mttr,
  nombreDeNeuf,
  parallele,
  politique,
  serie,
  seuilAlerte,
  tauxDeConsommation,
  type Incident,
} from '../src/lib/dispo.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('échelle des neuf (page 1 et chapitre 21 du livre)', () => {
  proche(indisponibiliteAutoriseeMinutes(0.999, 8760), 525.6); // 8 h 45 min 36 s par an
  proche(indisponibiliteAutoriseeMinutes(0.999, 730), 43.8); // mois moyen
  proche(indisponibiliteAutoriseeMinutes(0.999, 720), 43.2); // 30 jours
  proche(indisponibiliteAutoriseeMinutes(0.999, 672), 40.32); // février
  proche(indisponibiliteAutoriseeMinutes(0.9999, 8760), 52.56);
  proche(indisponibiliteAutoriseeMinutes(0.99999, 8760), 5.256);
  proche(indisponibiliteAutoriseeMinutes(0.99, 8760) / 60 / 24, 3.65);
  proche(nombreDeNeuf(0.999), 3, 1e-9);
  proche(nombreDeNeuf(0.9995), 3.30103, 1e-5);
});

test('disponibilité par requêtes (page 1)', () => {
  proche(1 - 1_200 / 2_000_000, 0.9994);
});

test('MTBF, MTTR et disponibilité (exemple 24.1 du livre)', () => {
  proche(disponibilite(8754, 8760), 0.999315, 1e-6);
  assert.equal(mtbf(8754, 4), 2188.5);
  assert.equal(mttr(6, 4), 1.5);
  proche(budgetRestantDepuisDispo(0.999, 0.9993), 30, 1e-6);
  proche(disponibiliteDepuisMtbfMttr(2188.5, 1.5), disponibilite(8754, 8760));
});

test('deux services de même disponibilité (quiz page 2)', () => {
  proche(disponibiliteDepuisMtbfMttr(1000, 10), disponibiliteDepuisMtbfMttr(100, 1));
  proche(disponibiliteDepuisMtbfMttr(1000, 10), 0.990099, 1e-6);
});

test('diviser le MTTR par 2 équivaut à doubler le MTBF (page 2)', () => {
  const base = disponibiliteDepuisMtbfMttr(720, 2);
  const mttrDivise = disponibiliteDepuisMtbfMttr(720, 1);
  const mtbfDouble = disponibiliteDepuisMtbfMttr(1440, 2);
  proche(mttrDivise, mtbfDouble);
  assert.ok(mttrDivise > base);
});

test('composition série et parallèle (page 2)', () => {
  proche(serie([0.999, 0.999, 0.999]), 0.997003);
  proche(parallele(0.999, 2), 0.999999);
  proche(parallele(0.99, 3), 0.999999);
  const etages = [
    { nom: 'DNS', dispo: 0.9999, exemplaires: 1 },
    { nom: 'Répartiteur', dispo: 0.9999, exemplaires: 1 },
    { nom: 'Application', dispo: 0.999, exemplaires: 2 },
    { nom: 'Base de données', dispo: 0.9995, exemplaires: 1 },
  ];
  proche(composition(etages), 0.99930, 1e-5);
  proche(composition(etages.map((e) => ({ ...e, exemplaires: 1 }))), 0.99830, 1e-5);
});

test('budget et politique (pages 3 et 4)', () => {
  proche(budgetMinutes(0.999, 30), 43.2);
  // 30 min consommées sur 43,8 → 68 % consommé (livre, 24.3)
  proche((30 / indisponibiliteAutoriseeMinutes(0.999, 730)) * 100, 68.49, 0.01);
  assert.equal(politique(60).niveau, 'vert');
  assert.equal(politique(30).niveau, 'jaune');
  assert.equal(politique(10).niveau, 'rouge');
  assert.equal(politique(11).niveau, 'orange');
});

test('taux de consommation et seuils d’alerte (page 4)', () => {
  proche(tauxDeConsommation(1, 0.999), 1000);
  proche(tauxDeConsommation(0.01, 0.999), 10);
  proche(heuresAvantEpuisement(30, 10), 72);
  proche(heuresAvantEpuisement(30, 1000) * 60, 43.2);
  proche(seuilAlerte(0.02, 30, 1), 14.4);
  proche(seuilAlerte(0.05, 30, 6), 6);
  proche(seuilAlerte(0.1, 30, 72), 1);
});

const fevrier: Incident[] = [
  { jour: 5, dureeMinutes: 45, impact: 1, libelle: 'Panne de la base de données' },
  { jour: 12, dureeMinutes: 20, impact: 1, libelle: 'Déploiement raté' },
  { jour: 18, dureeMinutes: 150, impact: 1, libelle: 'Attaque DDoS' },
  { jour: 25, dureeMinutes: 15, impact: 1, libelle: 'Coupure réseau' },
];

test('exercice de février (page 5)', () => {
  const total = 672;
  const panne = minutesConsommees(fevrier) / 60;
  proche(panne, 230 / 60);
  const a = disponibilite(total - panne, total);
  proche(a * 100, 99.4296, 1e-4);
  proche(mtbf(total - panne, 4), 167.04, 0.01);
  proche(mttr(panne, 4) * 60, 57.5);
  proche(disponibiliteDepuisMtbfMttr(mtbf(total - panne, 4), mttr(panne, 4)), a);
  proche(budgetMinutes(0.999, 28), 40.32);
  proche((230 / 40.32) * 100, 570.44, 0.01);
  proche(budgetRestantPct(0.999, 28, fevrier), -470.44, 0.01);
  // Sans le DDoS, le SLO n'est toujours pas tenu
  proche(budgetRestantPct(0.999, 28, fevrier.filter((i) => i.jour !== 18)), -98.41, 0.01);
  // DDoS ne touchant que 30 % des requêtes
  const partiel = fevrier.map((i) => (i.jour === 18 ? { ...i, impact: 0.3 } : i));
  proche(minutesConsommees(partiel), 125);
  // SLA à 99,5 % : 201,6 min autorisées, dépassé de 28,4 min
  proche(budgetMinutes(0.995, 28), 201.6);
});

test('mise en forme', () => {
  assert.equal(formatDuree(43.8), '43 min 48 s');
  assert.equal(formatDuree(525.6), '8 h 46 min');
  assert.equal(formatDuree(59.999), '1 h');
  assert.equal(formatDuree(60 * 24 * 1.99999), '2 j');
  assert.equal(formatDuree(5256), '3 j 16 h');
  assert.equal(formatDuree(0.4), '24 s');
  assert.equal(lireNombre('99,9'), 99.9);
  assert.equal(lireNombre('1 000'), 1000);
  assert.equal(lireNombre('57.5 '), 57.5);
  assert.ok(Number.isNaN(lireNombre('abc')));
});

test('autres valeurs citées dans les pages', () => {
  // page 1
  proche(indisponibiliteAutoriseeMinutes(0.9995, 720), 21.6);
  proche(disponibiliteParEvenements(4_500_000 - 3_150, 4_500_000), 0.9993);
  proche(indisponibiliteAutoriseeMinutes(0.9999, 730), 4.38); // 4 min 23 s
  assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(0.999, 744)), '44 min 38 s');
  assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(0.999, 672)), '40 min 19 s');
  // page 2
  proche(serie([0.999, 0.999, 0.999, 0.999, 0.999]), 0.995010, 1e-6);
  proche(composition([
    { nom: 'LB', dispo: 0.9999, exemplaires: 1 },
    { nom: 'App', dispo: 0.999, exemplaires: 2 },
    { nom: 'BDD', dispo: 0.9995, exemplaires: 1 },
  ]) * 100, 99.94, 0.005);
  proche(disponibiliteDepuisMtbfMttr(500, 0.5) * 100, 99.9, 0.005);
  // page 3 : marge SLO − SLA sur un mois moyen (2 h 55)
  assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(0.996, 730)), '2 h 55 min');
  // page 4
  assert.equal(formatDuree(budgetMinutes(0.99, 30)), '7 h 12 min');
  assert.equal(formatDuree(budgetMinutes(0.9999, 30)), '4 min 19 s');
  proche(tauxDeConsommation(0.04, 0.995), 8);
  proche(heuresAvantEpuisement(30, 8) / 24, 3.75);
  const partiel: Incident[] = [
    { jour: 3, dureeMinutes: 60, impact: 0.2 },
    { jour: 11, dureeMinutes: 30, impact: 0.33 },
    { jour: 19, dureeMinutes: 120, impact: 0.05 },
  ];
  assert.equal(politique(budgetRestantPct(0.999, 30, partiel)).niveau, 'jaune');
  assert.equal(politique(budgetRestantPct(0.9995, 30, partiel)).niveau, 'rouge');
  // page 5
  proche((230 / indisponibiliteAutoriseeMinutes(0.999, 730)) * 100, 525.1, 0.1);
  proche(budgetMinutes(0.995, 28) - 230, -28.4);
});

test('capacité N+1 (chapitre 21)', async () => {
  const { utilisationApresPerte, noeudsNecessaires } = await import('../src/lib/dispo.ts');
  // 3 serveurs de 400 req/s, pic à 1 000 req/s
  proche(utilisationApresPerte(3, 400, 1000), 0.8333, 1e-4);
  proche(utilisationApresPerte(3, 400, 1000, 1), 1.25);
  assert.equal(noeudsNecessaires(1000, 400, 1), 4);
  assert.equal(noeudsNecessaires(1000, 400, 1, 0.8), 5);
  assert.equal(noeudsNecessaires(800, 400, 0), 2);
  // actif-passif : deux nœuds, l'un suffit
  proche(utilisationApresPerte(2, 400, 300, 1), 0.75);
});

test('réplication et distance (chapitre 21)', async () => {
  const { allerRetourMinimalMs, ecrituresSequentiellesParSeconde } = await import('../src/lib/dispo.ts');
  proche(allerRetourMinimalMs(480), 6.24); // Paris – Francfort
  proche(allerRetourMinimalMs(5800), 75.4); // Paris – New York
  proche(allerRetourMinimalMs(100, 1), 1);
  proche(ecrituresSequentiellesParSeconde(2), 500);
  proche(ecrituresSequentiellesParSeconde(2 + 6.24), 121.36, 0.01);
});

test('nouvelles tentatives (chapitre 23)', async () => {
  const { amplificationTentatives, delaisReculExponentiel } = await import('../src/lib/dispo.ts');
  assert.equal(amplificationTentatives(3, 3), 64);
  assert.equal(amplificationTentatives(2, 4), 81);
  assert.equal(amplificationTentatives(3, 1), 4);
  assert.deepEqual(delaisReculExponentiel(100, 2, 1000, 6), [100, 200, 400, 800, 1000, 1000]);
});

test('tableau des neuf du chapitre 21 (an de 365 j, mois de 30 j)', () => {
  const attendu: [number, string, string][] = [
    [0.99, '3 j 16 h', '7 h 12 min'],
    [0.995, '1 j 20 h', '3 h 36 min'],
    [0.999, '8 h 46 min', '43 min 12 s'],
    [0.9995, '4 h 23 min', '21 min 36 s'],
    [0.9999, '52 min 34 s', '4 min 19 s'],
    [0.99999, '5 min 15 s', '26 s'],
  ];
  for (const [a, an, mois] of attendu) {
    assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(a, 8760)), an);
    assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(a, 720)), mois);
  }
});

test('valeurs citées dans les pages du chapitre 21', async () => {
  const { noeudsNecessaires, utilisationApresPerte, allerRetourMinimalMs } = await import('../src/lib/dispo.ts');
  // page 2
  assert.equal(noeudsNecessaires(1800, 500, 1, 0.8), 6);
  proche(utilisationApresPerte(6, 500, 1800, 1), 0.72);
  proche(utilisationApresPerte(4, 100, 280, 1), 0.9333, 1e-4);
  proche(utilisationApresPerte(3, 100, 270, 1), 1.35); // trois serveurs à 90 %
  // page 3
  proche(allerRetourMinimalMs(300), 3.9);
  proche(10_000 * 4 / 1000, 40);
  // page 4
  assert.equal(noeudsNecessaires(600, 250, 1, 0.8), 4);
  proche(utilisationApresPerte(4, 250, 600, 1), 0.8);
  proche(allerRetourMinimalMs(40), 0.52);
  assert.ok(2 * 250 < 600); // perte d'une zone : 2 serveurs ne tiennent pas le pic
  assert.equal(320 + 80 + 1200 + 60 + 50 + 220 + 120, 2050);
});

test('valeurs citées dans les pages du chapitre 23', async () => {
  const { amplificationTentatives, delaisReculExponentiel } = await import('../src/lib/dispo.ts');
  assert.equal(500 * amplificationTentatives(2, 3), 13_500);
  assert.equal(500 * amplificationTentatives(2, 1), 1_500);
  assert.equal(delaisReculExponentiel(200, 2, 100_000, 4)[3], 1600);
});
