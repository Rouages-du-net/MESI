// Vérifie les calculs du chapitre 15 et chaque valeur chiffrée citée dans ses pages.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanEchantillonnage,
  dimensionnerStockage,
  fluxMaximum,
  lireTraceparent,
  probabiliteAuMoinsUne,
  verdictCardinalite,
} from '../src/lib/centralisation.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

const P = { rapportIndexeBrut: 1, repliques: 1, remplissageMax: 0.75 };

test('dimensionnement : exemple de la section 15.3', () => {
  const tout180 = dimensionnerStockage(
    [
      { nom: 'Système et application', sources: 25, goParJourParSource: 0.5, conservationJours: 180 },
      { nom: 'Accès web', sources: 5, goParJourParSource: 4, conservationJours: 180 },
    ],
    P,
  );
  proche(tout180.brutParJour, 32.5);
  proche(tout180.stockageGo, 11_700); // ≈ 11,7 To
  proche(tout180.disqueGo, 15_600); // ≈ 15,6 To avec 25 % de marge
  const acces30 = dimensionnerStockage(
    [
      { nom: 'Système et application', sources: 25, goParJourParSource: 0.5, conservationJours: 180 },
      { nom: 'Accès web', sources: 5, goParJourParSource: 4, conservationJours: 30 },
    ],
    P,
  );
  proche(acces30.stockageGo, 5_700); // (20 × 2 × 30 + 12,5 × 2 × 180) / 1 000 ≈ 5,7 To
  proche(acces30.disqueGo, 7_600); // ≈ 7,6 To
  proche(acces30.categories[1].stockageGo, 1_200);
  proche(acces30.categories[0].stockageGo, 4_500);
});

test('dimensionnement : exercice de la section 15.9', () => {
  const ex = dimensionnerStockage(
    [
      { nom: 'Autres journaux', sources: 36, goParJourParSource: 0.4, conservationJours: 365 },
      { nom: 'Accès web', sources: 4, goParJourParSource: 6, conservationJours: 90 },
    ],
    P,
  );
  proche(ex.categories[1].brutParJour, 24);
  proche(ex.categories[1].stockageGo, 4_320);
  proche(ex.categories[0].brutParJour, 14.4);
  proche(ex.categories[0].stockageGo, 10_512, 1e-6);
  proche(ex.stockageGo, 14_832, 1e-6);
  proche(ex.disqueGo / 1000, 19.78, 0.01); // ≈ 19,8 To
  const unAn = dimensionnerStockage(
    [
      { nom: 'Autres journaux', sources: 36, goParJourParSource: 0.4, conservationJours: 365 },
      { nom: 'Accès web', sources: 4, goParJourParSource: 6, conservationJours: 365 },
    ],
    P,
  );
  proche(unAn.stockageGo, 28_032, 1e-6);
  proche(unAn.disqueGo / 1000, 37.38, 0.01); // ≈ 37,4 To
  // Sans réplique, la moitié
  proche(dimensionnerStockage([{ nom: 'x', sources: 1, goParJourParSource: 10, conservationJours: 10 }], { ...P, repliques: 0 }).stockageGo, 100);
  assert.throws(() => dimensionnerStockage([], { ...P, remplissageMax: 0 }), RangeError);
});

test('dimensionnement : question de la page (rapport indexé/brut de 1,2)', () => {
  const r = dimensionnerStockage([{ nom: 'Accès web', sources: 5, goParJourParSource: 4, conservationJours: 30 }], {
    ...P,
    rapportIndexeBrut: 1.2,
  });
  proche(r.stockageGo, 1_440);
});

test('cardinalité des étiquettes Loki', () => {
  assert.equal(fluxMaximum([{ nom: 'service_name', valeurs: 8 }, { nom: 'env', valeurs: 3 }, { nom: 'level', valeurs: 5 }]), 120);
  assert.equal(
    fluxMaximum([
      { nom: 'service_name', valeurs: 8 },
      { nom: 'env', valeurs: 3 },
      { nom: 'level', valeurs: 5 },
      { nom: 'host', valeurs: 40 },
    ]),
    4_800,
  );
  assert.equal(
    fluxMaximum([
      { nom: 'service_name', valeurs: 8 },
      { nom: 'env', valeurs: 3 },
      { nom: 'level', valeurs: 5 },
      { nom: 'user_id', valeurs: 50_000 },
    ]),
    6_000_000,
  );
  assert.equal(fluxMaximum([]), 1);
  assert.equal(verdictCardinalite(120), 'sain');
  assert.equal(verdictCardinalite(4_800), 'sain');
  assert.equal(verdictCardinalite(50_000), 'a-surveiller');
  assert.equal(verdictCardinalite(6_000_000), 'dangereux');
});

test('traceparent (section 15.7)', () => {
  const r = lireTraceparent('00-76aa74c9be15f962218d3b57c81a930a-181aa075751cc7df-03');
  assert.ok(!('erreur' in r));
  if ('erreur' in r) return;
  assert.equal(r.traceId, '76aa74c9be15f962218d3b57c81a930a');
  assert.equal(r.parentId, '181aa075751cc7df');
  assert.equal(r.options, 3);
  assert.equal(r.echantillonnee, true);
  assert.equal(r.aleatoire, true);
  const nonEch = lireTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00');
  assert.ok(!('erreur' in nonEch) && !nonEch.echantillonnee && !nonEch.aleatoire);
  const un = lireTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01');
  assert.ok(!('erreur' in un) && un.echantillonnee && !un.aleatoire);
  assert.ok('erreur' in lireTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7'));
  assert.ok('erreur' in lireTraceparent('ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'));
  assert.ok('erreur' in lireTraceparent('00-00000000000000000000000000000000-00f067aa0ba902b7-01'));
  assert.ok('erreur' in lireTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01'));
});

test('échantillonnage des traces (section 15.7.3)', () => {
  const b = bilanEchantillonnage({ requetesParSeconde: 200, tauxErreur: 0.001, taux: 0.1, porteesParTrace: 12 });
  proche(b.tracesParJour, 17_280_000);
  proche(b.erreursParJour, 17_280, 1e-6);
  proche(b.tete.traces, 1_728_000, 1e-6);
  proche(b.tete.erreurs, 1_728, 1e-6);
  proche(b.tete.portees, 20_736_000, 1e-3);
  proche(b.queue.erreurs, 17_280, 1e-6);
  proche(b.queue.traces, 1_743_552, 1e-3);
  // « La trace d'une erreur rare a 90 % de chances d'être jetée » avec 10 %
  proche(1 - probabiliteAuMoinsUne(1, 0.1), 0.9);
  proche(probabiliteAuMoinsUne(3, 0.1), 0.271, 1e-9);
  proche(probabiliteAuMoinsUne(3, 1), 1);
});

test('autres valeurs citées dans les pages du chapitre 15', () => {
  // Page 2 : part des journaux d'accès (20 Go sur 32,5) et sondes de santé
  assert.ok(20 / 32.5 > 0.6);
  assert.equal((86_400 / 5) * 3, 51_840);
  // Page 3 : durée nginx convertie en nanosecondes, taux ES|QL par tranche
  assert.equal(Math.round(7.272 * 1e9), 7_272_000_000);
  assert.equal(Math.round((1000 * 84) / 150) / 10, 56);
  assert.equal(Math.round((1000 * 55) / 150) / 10, 36.7);
  // Page 4 : LogQL et ES|QL comptent les mêmes 150 requêtes par tranche
  assert.equal(66 + 84, 150);
  assert.equal(95 + 55, 150);
  // Page 5 : la queue garde moins de 1 % de traces de plus que la tête
  const b = bilanEchantillonnage({ requetesParSeconde: 200, tauxErreur: 0.001, taux: 0.1, porteesParTrace: 12 });
  assert.ok(b.queue.traces / b.tete.traces - 1 < 0.01);
  // Page 6 : erreurs par minute de 10:10 à 10:17
  const parMinute = [16, 13, 18, 18, 19, 18, 20, 17];
  const somme = (t: number[]) => t.reduce((a, x) => a + x, 0);
  assert.equal(somme(parMinute.slice(0, 5)), 84);
  assert.equal(somme(parMinute.slice(5)), 55);
  assert.equal(somme(parMinute), 139);
});
