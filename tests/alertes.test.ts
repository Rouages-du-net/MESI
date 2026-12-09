// Vérifie les calculs du chapitre 16 et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/alertes.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANOMALIE_PANNE,
  ANOMALIE_ROBOT,
  CONFIG_BOUTIQUE,
  REGLE_COMMANDE,
  correspond,
  delaiFranchissementMin,
  developperSerie,
  distance,
  ecartsMedian,
  etatsAvecPour,
  heureCyclique,
  heureMinute,
  increments,
  horsSeuilFixe,
  incrementsScenario,
  madNormalise,
  mediane,
  nombreNotifications,
  periodeFiring,
  quantileHistogramme,
  router,
  seuilRegle,
  simulerBudget,
  simulerSeuilSimple,
  tauxSurFenetre,
  traficEssai,
  traiter,
  type Etiquettes,
  type RegleBudget,
} from '../src/lib/alertes.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

// L'instant 0 du test promtool de l'exercice final est 12:45 UTC.
const ORIGINE = 12 * 60 + 45;
const incident = (part: number, duree = 16) =>
  incrementsScenario({ debit: 300, debut: 76, duree, part, horizon: 120 });

test('clause for : pending puis firing, retour immédiat à inactive', () => {
  const c = [false, true, true, true, true, false, true];
  assert.deepEqual(etatsAvecPour(c, 2), ['inactive', 'pending', 'pending', 'firing', 'firing', 'inactive', 'pending']);
  assert.deepEqual(etatsAvecPour([true, false], 0), ['firing', 'inactive']);
});

test('taux sur fenêtre glissante', () => {
  const { total, erreurs } = incident(0.6);
  proche(tauxSurFenetre(erreurs, total, 85, 60), 0.1); // 10 min à 60 % sur 60 min : la description « 10% » du test du livre
  proche(tauxSurFenetre(erreurs, total, 80, 5), 0.6);
  proche(tauxSurFenetre(erreurs, total, 75, 60), 0);
});

test('heures', () => {
  assert.equal(heureMinute(0, ORIGINE), '12:45');
  assert.equal(heureMinute(76, ORIGINE), '14:01');
  assert.equal(heureMinute(85, ORIGINE), '14:10');
  assert.equal(heureMinute(95, ORIGINE), '14:20');
  assert.equal(heureMinute(-1, 0), '23:59');
});

test('exercice final : alerte de consommation rapide (reproduit promtool 2.45)', () => {
  // SLO 99,5 % : budget 0,5 %, seuil 14,4 × 0,5 % = 7,2 %
  proche(seuilRegle(REGLE_COMMANDE), 0.072);
  const { total, erreurs } = incident(0.6);
  const sim = simulerBudget(erreurs, total, REGLE_COMMANDE);
  assert.equal(sim.etats.indexOf('pending'), 83); // 14:08 : 8 min d'erreurs, 8 % sur l'heure
  proche(sim.tauxLong[82], 0.07); // 14:07 : 7 % < 7,2 %
  proche(sim.tauxLong[83], 0.08);
  assert.deepEqual(periodeFiring(sim.etats), { debut: 85, fin: 95 }); // 14:10 à 14:20
  assert.equal(sim.etats[96], 'inactive'); // 14:21 : la fenêtre de 5 min ne contient plus d'erreurs
  proche(delaiFranchissementMin(0.6, REGLE_COMMANDE), 7.2);
});

test('exercice final : 100 %, 25 %, 10 % d\'erreurs pendant 16 min', () => {
  const r100 = simulerBudget(incident(1).erreurs, incident(1).total, REGLE_COMMANDE);
  proche(delaiFranchissementMin(1, REGLE_COMMANDE), 4.32); // « un peu plus de 4 minutes »
  assert.equal(r100.etats.indexOf('pending'), 80);
  assert.equal(periodeFiring(r100.etats).debut, 82); // 14:07
  assert.equal(heureMinute(82, ORIGINE), '14:07');

  const r25 = simulerBudget(incident(0.25).erreurs, incident(0.25).total, REGLE_COMMANDE);
  proche(Math.max(...r25.tauxLong), 16 * 0.25 / 60); // 6,7 % sur l'heure
  proche(Math.max(...r25.tauxLong), 0.0667, 1e-4);
  assert.equal(periodeFiring(r25.etats).debut, null);
  proche(delaiFranchissementMin(0.25, REGLE_COMMANDE), 17.28); // il aurait fallu plus de 17 min

  const r10 = simulerBudget(incident(0.1, 120).erreurs, incident(0.1, 120).total, REGLE_COMMANDE);
  assert.equal(periodeFiring(r10.etats).debut, null); // 10 % > 7,2 %, mais il faudrait 43 min
  proche(delaiFranchissementMin(0.1, REGLE_COMMANDE), 43.2);
  assert.equal(delaiFranchissementMin(0.05, REGLE_COMMANDE), Infinity);
});

test('section 16.3 : scénario 1 du test boutique (SLO 99,9 %, 2 % d\'erreurs pendant 60 min)', () => {
  const regle: RegleBudget = { objectif: 0.999, facteur: 14.4, longue: 60, courte: 5, pour: 2 };
  proche(seuilRegle(regle), 0.0144);
  const s = incrementsScenario({ debit: 6000, debut: 421, duree: 60, part: 0.02, horizon: 500 });
  const sim = simulerBudget(s.erreurs, s.total, regle);
  assert.equal(sim.etats[450], 'inactive'); // 30 min d'erreurs : 1 % sur l'heure
  proche(sim.tauxLong[450], 0.01);
  assert.equal(sim.etats[470], 'firing'); // 50 min d'erreurs
  proche(sim.tauxLong[470], 0.01667, 1e-5); // « 1.667% » dans l'annotation attendue
  assert.equal(sim.etats[490], 'inactive');
  assert.deepEqual(periodeFiring(sim.etats), { debut: 466, fin: 481 }); // mesuré avec promtool 2.45 : 466 à 481
});

test('simulateur : pic bref de 2 minutes à 50 %', () => {
  const s = incrementsScenario({ debit: 300, debut: 76, duree: 2, part: 0.5, horizon: 120 });
  const budget = simulerBudget(s.erreurs, s.total, REGLE_COMMANDE);
  assert.equal(periodeFiring(budget.etats).debut, null); // 1,7 % sur l'heure
  proche(Math.max(...budget.tauxLong), 1 / 60);
  // l'alerte naïve « plus de 5 % sur 5 min » se déclenche
  const naive = simulerSeuilSimple(s.erreurs, s.total, 0.05, 5, 0);
  assert.deepEqual(periodeFiring(naive.etats), { debut: 76, fin: 81 });
});

test('Alertmanager : routage (identique à amtool config routes test)', () => {
  const r = (e: Etiquettes) => router(e).recepteur;
  assert.equal(r({ alertname: 'BudgetErreurConsommationRapide', severity: 'critical', job: 'boutique' }), 'astreinte');
  assert.equal(r({ alertname: 'CommandeLente', severity: 'warning', job: 'boutique' }), 'courriel-exploitation');
  assert.equal(r({ alertname: 'CertificatExpireBientot', severity: 'ticket' }), 'tickets');
  assert.equal(r({ alertname: 'Watchdog', severity: 'none' }), 'homme-mort'); // la 1re route l'emporte sur severity="none"
  assert.equal(r({ alertname: 'DisquePleinSous24h', severity: 'warning', instance: 'bdd1.exemple.fr:9100' }), 'courriel-exploitation');
  assert.equal(r({ alertname: 'Inconnue' }), 'courriel-exploitation');
  assert.equal(CONFIG_BOUTIQUE.routes.length, 4);
  assert.equal(CONFIG_BOUTIQUE.inhibitions.length, 2);
});

test('Alertmanager : sélecteurs', () => {
  assert.ok(correspond({ nom: 'job', op: '=~', valeur: '.+' }, { job: 'boutique' }));
  assert.ok(!correspond({ nom: 'job', op: '=~', valeur: '.+' }, {}));
  assert.ok(!correspond({ nom: 'alertname', op: '=~', valeur: 'Commande' }, { alertname: 'CommandeLente' })); // ancrée
  assert.ok(correspond({ nom: 'instance', op: '!=', valeur: 'x' }, {}));
});

const SITE: Etiquettes = { alertname: 'SiteInjoignableDepuisExterieur', severity: 'critical', job: 'blackbox_http', instance: 'https://www.exemple.fr/' };
const LENTE: Etiquettes = { alertname: 'CommandeLente', severity: 'warning', job: 'boutique' };
const DISQUE: Etiquettes = { alertname: 'DisquePleinSous24h', severity: 'warning', job: 'node', instance: 'bdd1.exemple.fr:9100' };

test('Alertmanager : inhibition et silence (scénario amtool du livre)', () => {
  const sans = traiter([SITE, LENTE, DISQUE], []);
  assert.deepEqual(sans.map((t) => t.statut), ['notifiee', 'inhibee', 'notifiee']);
  assert.equal(sans[1].cause, 'SiteInjoignableDepuisExterieur');
  assert.equal(nombreNotifications(sans), 2);

  const avec = traiter([SITE, LENTE, DISQUE], [[{ nom: 'instance', op: '=', valeur: 'bdd1.exemple.fr:9100' }]]);
  assert.deepEqual(avec.map((t) => t.statut), ['notifiee', 'inhibee', 'silencee']);
  assert.equal(nombreNotifications(avec), 1);

  // Le silence trop large fait taire aussi une vraie panne sans rapport
  const large = traiter([SITE, LENTE, DISQUE], [[{ nom: 'job', op: '=~', valeur: '.+' }]]);
  assert.equal(nombreNotifications(large), 0);

  // Sans la panne du site, CommandeLente part par courriel
  assert.equal(traiter([LENTE], [])[0].statut, 'notifiee');
});

test('Alertmanager : critical masque le warning de même nom et même instance', () => {
  const c = { alertname: 'Latence', severity: 'critical', instance: 'web1' };
  const w = { alertname: 'Latence', severity: 'warning', instance: 'web1' };
  const w2 = { alertname: 'Latence', severity: 'warning', instance: 'web2' };
  assert.deepEqual(traiter([c, w, w2], []).map((t) => t.statut), ['notifiee', 'inhibee', 'notifiee']);
});

test('Alertmanager : regroupement de 50 cibles injoignables', () => {
  const cibles = Array.from({ length: 50 }, (_, i) => ({ alertname: 'CibleInjoignable', severity: 'warning', job: 'node', instance: `srv${i}:9100` }));
  const t = traiter(cibles, []);
  assert.equal(t.filter((x) => x.statut === 'notifiee').length, 50);
  assert.equal(nombreNotifications(t), 1); // group_by alertname, job : une seule notification
});

test('médiane et MAD', () => {
  assert.equal(mediane([3, 1, 2]), 2);
  assert.equal(mediane([4, 1, 2, 3]), 2.5);
  proche(madNormalise([1, 2, 3, 4, 100]), 1.4826); // une valeur aberrante ne pèse presque pas
});

test('section 16.5 : jeu d\'essai, seuil fixe et écart à la médiane', () => {
  const serie = traficEssai();
  assert.equal(serie.length, 360); // 15 jours × 24 h
  const valeur = (h: string) => serie.find((p) => p.horodatage === h)!.valeur;
  assert.equal(valeur(ANOMALIE_ROBOT.horodatage), 420);
  assert.equal(valeur(ANOMALIE_PANNE.horodatage), 410);
  assert.equal(valeur('2026-02-15T14'), 910);
  assert.equal(valeur('2026-02-16T03'), 107);

  // Seuil fixe « moins de 100 ou plus de 1 000 » : 8 alertes, 5 creux nocturnes et 3 pointes, aucune anomalie
  const fixe = horsSeuilFixe(serie, 100, 1000);
  assert.equal(fixe.length, 8);
  assert.equal(fixe.filter((p) => p.valeur < 100).length, 5);
  assert.equal(fixe.filter((p) => p.valeur > 1000).length, 3);
  assert.ok(fixe.every((p) => p.horodatage !== ANOMALIE_ROBOT.horodatage && p.horodatage !== ANOMALIE_PANNE.horodatage));

  // Écart à la médiane, seuil 4 : exactement les deux anomalies (résultat identique au script Python du livre)
  const e = ecartsMedian(serie);
  assert.deepEqual(e.map((x) => x.horodatage), [ANOMALIE_ROBOT.horodatage, ANOMALIE_PANNE.horodatage]);
  assert.equal(e[0].mediane, 110);
  proche(e[0].score, 41.8, 0.05);
  assert.equal(e[1].mediane, 944);
  proche(e[1].score, -10.6, 0.05);

  // Sensibilité au seuil : 2 signalements de 3 à 10, 16 au seuil de 2
  for (const s of [3, 6, 10]) assert.equal(ecartsMedian(serie, s).length, 2);
  assert.equal(ecartsMedian(serie, 2).length, 16);
  // Pas de verdict les 5 premiers jours (historique insuffisant)
  assert.ok(ecartsMedian(serie, 0).every((x) => x.index >= 5 * 24));
});

test('section 16.5 : codage cyclique des heures', () => {
  proche(distance(heureCyclique(23), heureCyclique(0)), 0.26, 0.005);
  proche(distance(heureCyclique(12), heureCyclique(0)), 2, 1e-9);
});

test('histogram_quantile : p95 des tests promtool', () => {
  // Test boutique, scénario 2 : par minute, 20 requêtes sous 0,5 s, 40 sous 1 s, 100 sous 2,5 s
  proche(quantileHistogramme(0.95, [{ le: 0.5, cumul: 20 }, { le: 1, cumul: 40 }, { le: 2.5, cumul: 100 }, { le: Infinity, cumul: 100 }]), 2.375);
  // Exercice final, validation dégradée : 60, 90, 150, 290 sous 0,5 / 1 / 2,5 / 5 s, sur 300
  const p = quantileHistogramme(0.95, [{ le: 0.5, cumul: 60 }, { le: 1, cumul: 90 }, { le: 2.5, cumul: 150 }, { le: 5, cumul: 290 }, { le: Infinity, cumul: 300 }]);
  proche(p, 4.911, 0.0005);
  // Avant le déploiement : 285 sur 300 sous 0,5 s, p95 = 0,5 s
  proche(quantileHistogramme(0.95, [{ le: 0.5, cumul: 285 }, { le: 1, cumul: 300 }, { le: Infinity, cumul: 300 }]), 0.5);
});

test('exercice final : les trois alertes rejouées depuis les séries du test promtool', () => {
  assert.deepEqual(developperSerie('0+300x3 6x1 1 2'), [0, 300, 600, 900, 6, 6, 1, 2]);
  assert.equal(developperSerie('0+300x75').length, 76);
  assert.deepEqual(developperSerie('20e9-40e6x1'), [20e9, 19.96e9]);

  // Erreurs : séries telles qu'écrites dans boutique-commande_test.yml
  const ok = increments(developperSerie('0+300x75 22620+120x15 24720+300x28'));
  const ko = increments(developperSerie('0x75 180+180x15 2880x28'));
  const total = ok.map((v, i) => v + ko[i]);
  const budget = simulerBudget(ko, total, REGLE_COMMANDE);
  assert.deepEqual(periodeFiring(budget.etats), { debut: 85, fin: 95 }); // 14:10 – 14:20

  // Pool : alerte si actives / max ≥ 0,9 pendant 5 min
  const pool = developperSerie('6x67 8+2x6 20x16 6x28').map((v) => v / 20 >= 0.9);
  const etatsPool = etatsAvecPour(pool, 5);
  assert.equal(pool.indexOf(true), 73); // 13:58 : 18 connexions sur 20
  assert.deepEqual(periodeFiring(etatsPool), { debut: 78, fin: 91 }); // 14:03 – 14:16
  assert.equal(heureMinute(78, ORIGINE), '14:03');
  assert.equal(heureMinute(91, ORIGINE), '14:16');

  // Lenteur : p95 sur 5 min (histogram_quantile) > 2 s pendant 5 min
  const seaux = [
    { le: 0.5, s: '0+285x67 19155+60x23 20820+285x28' },
    { le: 1, s: '0+300x67 20190+90x23 22560+300x28' },
    { le: 2.5, s: '0+300x67 20250+150x23 24000+300x28' },
    { le: 5, s: '0+300x67 20390+290x23 27360+300x28' },
    { le: Infinity, s: '0+300x120' },
  ].map((b) => ({ le: b.le, inc: increments(developperSerie(b.s)) }));
  const p95 = (t: number) =>
    quantileHistogramme(
      0.95,
      seaux.map((b) => ({ le: b.le, cumul: b.inc.slice(Math.max(1, t - 4), t + 1).reduce((a, x) => a + x, 0) })),
    );
  proche(p95(67), 0.5);
  proche(p95(68), 3.839, 0.001); // valeur relevée avec promtool à 68m
  proche(p95(74), 4.911, 0.001); // « p95 = 4.911s » dans l'annotation attendue
  const lente = Array.from({ length: 121 }, (_, t) => t >= 1 && p95(t) > 2);
  const etatsLente = etatsAvecPour(lente, 5);
  assert.deepEqual(periodeFiring(etatsLente), { debut: 73, fin: 95 }); // 13:58 – 14:20
  assert.equal(heureMinute(73, ORIGINE), '13:58');

  // Le tableau des relevés de l'énoncé se retrouve dans ces séries
  proche(p95(70), 4.73, 0.005); // 13:55
  proche(p95(73), 4.91, 0.005); // 13:58
  proche(p95(95), 3.84, 0.005); // 14:20
  proche(p95(100), 0.5); // 14:25
  proche(tauxSurFenetre(ko, total, 80, 5), 0.6); // 14:05
  proche(tauxSurFenetre(ko, total, 95, 5), 0.12); // 14:20
  assert.equal(developperSerie('6x67 8+2x6 20x16 6x28')[70], 12); // 13:55 : 12 / 20

  // Journal PostgreSQL : 3 requêtes lentes, 4 034 ms en moyenne
  proche((3611.274 + 4102.881 + 4388.019) / 3, 4034, 0.5);
});
