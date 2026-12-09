// Vérifie les calculs du chapitre 13 et chaque valeur chiffrée citée dans ses pages.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  augmentation,
  cardinaliteCompteur,
  cardinaliteHistogramme,
  centile,
  compteurSimule,
  debit,
  debitDeLaSomme,
  dureesSimulees,
  echantillonNormal,
  heuresAvantZero,
  histogramQuantile,
  moyenne,
  previsionLineaire,
  probitNormale,
  secondesAvantTourCompteur,
  sommeHistogrammes,
  tauxErreur,
  versHistogramme,
  type Tranche,
} from '../src/lib/supervision.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('loi normale : quantiles connus', () => {
  proche(probitNormale(0.5), 0, 1e-9);
  proche(probitNormale(0.975), 1.959964, 1e-6);
  proche(probitNormale(0.01), -2.326348, 1e-6);
  const e = echantillonNormal(1000, 120, 20);
  proche(moyenne(e), 120, 1e-6);
  assert.throws(() => probitNormale(1), RangeError);
});

test('centile par la méthode du rang le plus proche (arrondi comme Python)', () => {
  const v = Array.from({ length: 10 }, (_, i) => i + 1); // 1..10
  assert.equal(centile(v, 50), 5);
  assert.equal(centile(v, 90), 9);
  assert.equal(centile(v, 95), 10); // 9,5 → 10 (pair)
  assert.equal(centile(v, 25), 2); // 2,5 → 2 (pair)
  assert.equal(centile(v, 1), 1);
  assert.equal(centile(v, 100), 10);
});

test('la moyenne ment (page 2) : 1 000 requêtes, 5 % bloquées', () => {
  const p = { total: 1000, partLentes: 0.05, normaleMs: 120, ecartNormaleMs: 20, lenteMs: 3000, ecartLenteMs: 400 };
  const d = dureesSimulees(p);
  assert.equal(d.length, 1000);
  assert.equal(Math.round(moyenne(d)), 264);
  assert.equal(Math.round(centile(d, 50)), 121);
  assert.equal(Math.round(centile(d, 90)), 152);
  assert.equal(Math.round(centile(d, 95)), 186);
  assert.equal(Math.round(centile(d, 99)), 3323);
  // Sans requêtes lentes, la moyenne vaut 120 ms ; avec 2 % de requêtes lentes, 178 ms
  assert.equal(Math.round(moyenne(dureesSimulees({ ...p, partLentes: 0 }))), 120);
  assert.equal(Math.round(moyenne(dureesSimulees({ ...p, partLentes: 0.02 }))), 178);
  // Avec 2 % de requêtes lentes, le p95 ne voit rien (157 ms), le p99 si (2 975 ms)
  assert.equal(Math.round(centile(dureesSimulees({ ...p, partLentes: 0.02 }), 95)), 157);
  assert.equal(Math.round(centile(dureesSimulees({ ...p, partLentes: 0.02 }), 99)), 2975);
});

// Les valeurs attendues des histogrammes ont été obtenues avec « promtool test rules »
// (Prometheus 2.45) : histogram_quantile(q, rate(d_bucket[5m])) sur des compteurs linéaires.
const exposition: Tranche[] = [
  { le: 0.1, cumul: 480 },
  { le: 0.25, cumul: 910 },
  { le: 0.5, cumul: 975 },
  { le: 1, cumul: 990 },
  { le: Infinity, cumul: 1000 },
];

test('histogram_quantile : mêmes résultats que promtool', () => {
  proche(histogramQuantile(0.5, exposition), 0.10697674418604652, 1e-12);
  proche(histogramQuantile(0.9, exposition), 0.24651162790697675, 1e-12);
  proche(histogramQuantile(0.95, exposition), 0.40384615384615385, 1e-12);
  assert.equal(histogramQuantile(0.99, exposition), 1);
  assert.equal(histogramQuantile(0.999, exposition), 1); // rang dans +Inf : borne de la dernière tranche finie
  assert.equal(histogramQuantile(1.5, exposition), Infinity);
  assert.ok(Number.isNaN(histogramQuantile(0.5, exposition.slice(0, 4)))); // pas de +Inf
  assert.ok(Number.isNaN(histogramQuantile(0.5, [{ le: 1, cumul: 0 }, { le: Infinity, cumul: 0 }])));
});

test('exercice de la boutique (page 6) : p95 par route', () => {
  const produits = [{ le: 0.25, cumul: 49 }, { le: 1, cumul: 50 }, { le: Infinity, cumul: 50 }];
  const commande = [{ le: 0.25, cumul: 5 }, { le: 1, cumul: 7.5 }, { le: Infinity, cumul: 10 }];
  proche(histogramQuantile(0.95, produits), 0.2423469387755102, 1e-12); // promtool, livre
  assert.equal(histogramQuantile(0.95, commande), 1); // trompeur : 25 % au-delà de 1 s
  // Avec une tranche à 2,5 s où tombent 9,6 des 10 requêtes, le p95 devient lisible
  const commande2 = [{ le: 0.25, cumul: 5 }, { le: 1, cumul: 7.5 }, { le: 2.5, cumul: 9.6 }, { le: Infinity, cumul: 10 }];
  proche(histogramQuantile(0.95, commande2), 1 + 1.5 * ((9.5 - 7.5) / 2.1), 1e-12);
  proche(histogramQuantile(0.95, commande2), 2.4286, 1e-4);
});

test('agréger : la moyenne des centiles n’est pas le centile', () => {
  // Livre : p95 de web1 0,338 s et de web2 1,734 s (promtool) ; leur moyenne 1,036 s
  proche((0.338 + 1.734) / 2, 1.036, 1e-12);
  // Démonstration sur des histogrammes construits ici
  const bornes = [0.1, 0.25, 0.5, 1, 2.5, 5];
  const rapide = versHistogramme(echantillonNormal(1000, 0.15, 0.05), bornes);
  const lent = versHistogramme(echantillonNormal(2000, 1.2, 0.4), bornes);
  const global = histogramQuantile(0.95, sommeHistogrammes([rapide, lent]));
  const moyenneDesP95 = (histogramQuantile(0.95, rapide) + histogramQuantile(0.95, lent)) / 2;
  assert.ok(global > moyenneDesP95);
  assert.throws(() => sommeHistogrammes([rapide, versHistogramme([1], [0.1, 1])]));
});

test('cardinalité (page 2 et exercice)', () => {
  assert.equal(cardinaliteCompteur([5, 40, 8, 6]), 9600);
  assert.equal(cardinaliteHistogramme([5, 40, 6], 12), 16800);
  assert.equal(cardinaliteHistogramme([5, 40, 6, 20000], 12), 336_000_000);
  // Gabarit de route au lieu d'URL : 40 routes au lieu d'une par client et par route
  assert.equal(cardinaliteHistogramme([5, 6], 12) * 40, 16800);
});

test('compteurs : rate() puis sum(), jamais l’inverse (page 4)', () => {
  const web1 = compteurSimule(10, 1000, 30, 10);
  const web2 = compteurSimule(20, 5000, 30, 10, 150); // redémarre à t = 150 s
  assert.equal(augmentation(web1), 2700);
  proche(debit(web1), 10);
  // La remise à zéro est reconnue ; l'intervalle du redémarrage est perdu (comme dans Prometheus)
  assert.equal(augmentation(web2), 4800);
  proche(debit(web2), 17.78, 0.01);
  // Somme puis débit : la chute de la somme est prise pour une remise à zéro
  proche(debitDeLaSomme([web1, web2]), 35.93, 0.01);
  proche(debit(web1) + debit(web2), 27.78, 0.01); // sum(rate(...)) : seul l'intervalle du redémarrage est perdu
  // Sans redémarrage, les deux ordres donnent 30
  proche(debitDeLaSomme([web1, compteurSimule(20, 5000, 30, 10)]), 30, 1e-9);
  proche(debit(web1) + debit(compteurSimule(20, 5000, 30, 10)), 30, 1e-9);
});

test('taux d’erreur (page 4 et exercice)', () => {
  proche(tauxErreur(1, 31), 0.03225806451612903, 1e-15); // livre : 3,2 %
  proche(tauxErreur(0.5, 60), 0.008333333333333333, 1e-15); // global : 0,83 %
  assert.equal(tauxErreur(0.5, 10), 0.05); // /commande : 5 %
  assert.ok(Number.isNaN(tauxErreur(0, 0)));
});

test('prévision de remplissage (exercice)', () => {
  proche(previsionLineaire(47.6, -2.4, 24), -10, 1e-9);
  proche(heuresAvantZero(47.6, -2.4), 19.83, 0.01);
  assert.equal(heuresAvantZero(47.6, 0), Infinity);
});

test('compteur SNMP 32 bits à 1 Gbit/s (page 5)', () => {
  proche(secondesAvantTourCompteur(32, 125_000_000), 34.36, 0.01); // moins d'une minute
  proche(secondesAvantTourCompteur(64, 125_000_000) / (365 * 86400), 4680, 1); // des millénaires
});
