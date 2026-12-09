// Vérifie les calculs du chapitre 30 (cas d'un éditeur SaaS dans la santé) et chaque valeur
// chiffrée citée dans ses pages.
// Lancer : node --test tests/cas-sante.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AFFIRMATIONS,
  ASTREINTE_SOINS,
  CONSTATS,
  HORIZONS,
  OBJECTIFS_REPRISE,
  PERIMETRES,
  REGLE_PLAN_DE_SOINS,
  TACHES_HDS,
  bilanAstreinte,
  bilanSli,
  budgetSlaMoisMin,
  corrigerAffirmations,
  corrigerChoix,
  declenchementCopieMin,
  delaisAlertePlan,
  dispoMois,
  estimationRtoBase,
  formatHeureDuJour,
  lireHeureDuJour,
  partBudgetIncident,
  partBudgetParHeure,
  pertePiecesJointesMin,
} from '../src/lib/cas-sante.ts';
import { budgetMinutes } from '../src/lib/dispo.ts';
import { seuilRegle } from '../src/lib/alertes.ts';
import { debitReseauMoS, dureeTransfertH, formatHeures } from '../src/lib/sauvegarde.ts';
import { prioriteMatrice } from '../src/lib/priorisation.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('priorités : neuf constats, réponses attendues et réponses acceptées', () => {
  assert.equal(CONSTATS.length, 9);
  assert.deepEqual(
    CONSTATS.map((c) => c.numero),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  const cles = HORIZONS.map((h) => h.cle);
  for (const c of CONSTATS) {
    assert.ok(cles.includes(c.attendu));
    for (const a of c.acceptes ?? []) assert.ok(cles.includes(a) && a !== c.attendu);
  }
  // Le plan proposé, tel quel, obtient 9 sur 9
  const plan = Object.fromEntries(CONSTATS.map((c) => [c.id, c.attendu]));
  assert.equal(corrigerChoix(CONSTATS, plan).justes, 9);
  // Le seul constat à traiter dans la journée sans discussion : le flux hors EEE
  assert.deepEqual(
    CONSTATS.filter((c) => c.attendu === 'immediat').map((c) => c.numero),
    [1],
  );
  // Mode dégradé et astreinte : « tout de suite » est accepté ; tout reporter après l'audit ne l'est pas
  const c = corrigerChoix(CONSTATS, { c2: 'immediat', c4: 'immediat', c3: 'apres-audit', c9: '' });
  assert.equal(c.repondues, 3);
  assert.equal(c.justes, 2);
  assert.equal(c.details.find((d) => d.id === 'c3')?.juste, false);
  // Trois constats après l'audit : SLA, CRA, RGAA
  assert.deepEqual(
    CONSTATS.filter((x) => x.attendu === 'apres-audit').map((x) => x.numero),
    [7, 8, 9],
  );
});

test('mode dégradé : alerte de copie périmée à 2 h 11 (promtool 2.45)', () => {
  assert.equal(declenchementCopieMin(0), 131); // EHPAD B : plus de copie après t = 0
  assert.equal(formatHeures(131 / 60), '2 h 11 min');
  assert.equal(declenchementCopieMin(60), 191); // EHPAD C : poste éteint après la copie de t = 60 min
  // Exercice : dernière copie à 23 h 40 → alerte à 1 h 51 (1,85 h)
  const t = declenchementCopieMin(23 * 60 + 40) % 1440;
  assert.equal(formatHeureDuJour(t), '1 h 51');
  proche(t / 60, 1.85);
  assert.equal(formatHeureDuJour((23 * 60 + 40 + 121) % 1440), '1 h 41');
});

test('budget d’erreur : seuil 1,44 % ; 5 % d’erreurs → pending à 18 min, firing à 20 min', () => {
  proche(seuilRegle(REGLE_PLAN_DE_SOINS), 0.0144);
  assert.deepEqual(delaisAlertePlan(0.05), { pending: 18, firing: 20 }); // confirmé par promtool
  proche((0.0144 / 0.05) * 60, 17.28); // seuil franchi au bout de 17,3 min d'erreurs
  // 2 % d'erreurs : 43,2 min (chapitre 16) ; pending à 44, firing à 46
  assert.deepEqual(delaisAlertePlan(0.02), { pending: 44, firing: 46 });
  // 1 % d'erreurs : jamais (le taux sur l'heure plafonne à 1 %)
  assert.equal(delaisAlertePlan(0.01).firing, Infinity);
  // 14,4 : 2 % du budget sur 30 jours, 2,14 % sur 28 jours
  proche(partBudgetParHeure(14.4, 30), 0.02);
  proche(partBudgetParHeure(14.4, 28), 0.0214, 5e-5);
});

test('sauvegardes : estimation du RTO de la base (rto.py) et RPO des pièces jointes', () => {
  proche(debitReseauMoS(2.5), 250);
  proche(dureeTransfertH(400, 250), 0.4444, 1e-4);
  proche(dureeTransfertH(400, 250) * 3600, 1600, 1e-6); // 26 min 40 s
  proche(0.25 + 0.5 + 0.75 + 1.5, 3);
  const { totalH } = estimationRtoBase();
  proche(totalH, 3.4444, 1e-4);
  assert.equal(formatHeures(totalH), '3 h 27 min');
  // Le test réel de mars a duré 3 h 40 : il manquait le rejeu des journaux (13 min environ)
  proche(3 + 40 / 60 - totalH, 13 / 60, 0.01);
  assert.equal(formatHeures(estimationRtoBase(13 / 60).totalH), '3 h 40 min');
  // Marges sur le RTO de 4 h : 20 min en mars, 55 min en septembre
  assert.equal(4 * 60 - (3 * 60 + 40), 20);
  assert.equal(4 * 60 - (3 * 60 + 5), 55);
  // Pièces jointes : RPO 1 h
  assert.equal(OBJECTIFS_REPRISE[1].rpoMin, 60);
  proche(pertePiecesJointesMin(60, 10), 70); // toutes les heures : 1 h 10 au pire
  proche(pertePiecesJointesMin(30, 10), 40); // toutes les 30 min : 40 min
  proche(pertePiecesJointesMin(24 * 60, 30), 1470); // avant : une copie par jour
  // 2 To de pièces jointes à 250 Mo/s : 2 h 13, sous le RTO de 24 h
  assert.equal(formatHeures(dureeTransfertH(2000, 250)), '2 h 13 min');
});

test('astreinte : charge, escalade, repos', () => {
  const b = bilanAstreinte(ASTREINTE_SOINS);
  proche(b.semainesPrimaireParAn, 8.667, 1e-3);
  proche(b.semainesParAn, 17.333, 1e-3);
  proche(b.appelsNuitParPersonneAn, 6.93, 0.01); // environ 7 nuits interrompues par an
  proche(b.heuresInterventionParPersonneAn, 5.78, 0.01); // environ 6 h d'intervention de nuit
  assert.equal(b.priseEnChargeAuPireMin, 30); // 15 + 15
  assert.equal(b.delaiTenuAuPire, false); // aucune marge pour intervenir en 30 min
  assert.equal(formatHeureDuJour(b.repriseMin), '14 h 30'); // fin à 3 h 30 + 11 h
  assert.equal(b.objectifAppelsTenu, true);
  assert.equal(b.delaiTresCourt, false);
  // Escalade à 10 min : prise en charge au plus tard à 25 min
  const e = bilanAstreinte({ ...ASTREINTE_SOINS, delaiEscaladeMin: 10 });
  assert.equal(e.priseEnChargeAuPireMin, 25);
  assert.equal(e.delaiTenuAuPire, true);
  // Avant : 2 personnes joignables en permanence, 5 minutes, 30 alertes par semaine au pire
  const avant = bilanAstreinte({
    ...ASTREINTE_SOINS,
    personnes: 2,
    appelsNuitParSemaine: 30,
    delaiAccuseMin: 5,
    delaiEscaladeMin: 5,
    delaiInterventionMin: 5,
  });
  assert.equal(avant.semainesParAn, 52);
  assert.equal(avant.priseEnChargeAuPireMin, 10);
  assert.equal(avant.objectifAppelsTenu, false);
  assert.equal(avant.delaiTresCourt, true);
  // Sans secondaire, la prise en charge n'est jamais garantie
  assert.equal(bilanAstreinte({ ...ASTREINTE_SOINS, rolesParSemaine: 1 }).priseEnChargeAuPireMin, Infinity);
  // Primaire seul sur 6 personnes : environ 9 semaines (le chiffre du livre)
  proche(bilanAstreinte({ ...ASTREINTE_SOINS, rolesParSemaine: 1 }).semainesParAn, 8.667, 1e-3);
});

test('heures du jour', () => {
  assert.equal(lireHeureDuJour('3 h 30'), 210);
  assert.equal(lireHeureDuJour('3:30'), 210);
  assert.equal(lireHeureDuJour('14h'), 840);
  assert.equal(lireHeureDuJour('7'), 420);
  assert.ok(Number.isNaN(lireHeureDuJour('25 h')));
  assert.ok(Number.isNaN(lireHeureDuJour('midi')));
  assert.equal(formatHeureDuJour(600), '10 h');
  assert.equal(formatHeureDuJour(23 * 60 + 30 + 11 * 60), '10 h 30');
});

test('priorités : plan de soins indisponible dans un seul EHPAD la nuit → P1', () => {
  assert.equal(prioriteMatrice('eleve', 'eleve'), 'P1');
  assert.equal(prioriteMatrice('moyen', 'eleve'), 'P2'); // lenteur forte aux transmissions
});

test('périmètre HDS : douze tâches, trois périmètres', () => {
  assert.equal(TACHES_HDS.length, 12);
  const cles = PERIMETRES.map((p) => p.cle);
  for (const t of TACHES_HDS) assert.ok(cles.includes(t.attendu));
  const compte = (p: string) => TACHES_HDS.filter((t) => t.attendu === p).length;
  assert.equal(compte('plateforme'), 4);
  assert.equal(compte('editeur'), 4);
  assert.equal(compte('hors-hds'), 4);
  assert.deepEqual(
    TACHES_HDS.filter((t) => t.aConfirmer).map((t) => t.id),
    ['h7'],
  );
});

test('mesure du service : SLI, budget, mois de 31 jours, panne de mars 2025', () => {
  const b = bilanSli(2940, 9_800_000);
  proche(b.sli, 0.9997);
  proche(b.echecsAutorises, 9800, 1e-6);
  proche(b.partConsommee, 0.3);
  assert.equal(b.politique.niveau, 'vert');
  assert.equal(31 * 1440, 44_640);
  proche(budgetSlaMoisMin(31), 44.64, 1e-9);
  proche(budgetSlaMoisMin(28), 40.32, 1e-9);
  proche(budgetSlaMoisMin(30), 43.2, 1e-9);
  proche(dispoMois(130, 31), 0.99709, 1e-5);
  assert.equal((dispoMois(130, 31) * 100).toFixed(2), '99.71');
  assert.ok(130 > budgetSlaMoisMin(31)); // SLA non tenu
});

test('question 6 : incident de 47 min pour un tiers des établissements', () => {
  proche(budgetMinutes(0.999, 28), 40.32, 1e-9);
  proche(47 / 3, 15.67, 0.005);
  proche(partBudgetIncident(47, 1 / 3), 0.389, 0.001);
  proche(partBudgetIncident(47, 1), 1.166, 0.001); // panne totale : 117 % du budget
});

test('affirmations : chaque verdict est confirmé par le calcul', () => {
  assert.equal(AFFIRMATIONS.length, 12);
  const verdict = Object.fromEntries(AFFIRMATIONS.map((a) => [a.id, a.exacte]));
  assert.equal(verdict.a1, bilanSli(2940, 9_800_000).sli >= 0.99969 && bilanSli(2940, 9_800_000).sli < 0.99975);
  assert.equal(verdict.a2, Math.abs(bilanSli(2940, 9_800_000).partConsommee - 0.3) < 1e-9);
  assert.equal(verdict.a3, Math.abs(budgetSlaMoisMin(31) - 43.2) < 0.05);
  assert.equal(verdict.a4, (dispoMois(130, 31) * 100).toFixed(2) === '99.71');
  assert.equal(verdict.a5, 3 * 60 + 5 <= 4 * 60);
  assert.equal(verdict.a6, 40 <= 5 * 60 && 2 * 60 + 10 <= 4 * 60);
  assert.equal(verdict.a7, pertePiecesJointesMin(60, 10) <= 60);
  assert.equal(verdict.a8, declenchementCopieMin(0) === 130);
  assert.equal(verdict.a9, Math.round(bilanAstreinte(ASTREINTE_SOINS).semainesParAn) === 9);
  assert.equal(verdict.a10, bilanAstreinte(ASTREINTE_SOINS).objectifAppelsTenu);
  assert.equal(verdict.a11, Math.abs(partBudgetParHeure(14.4, 28) - 0.02) < 1e-9);
  assert.equal(verdict.a12, 0.996 >= 0.99);
  // 0,8 × 8,7 ≈ 7 nuits interrompues par an (affirmation a10)
  assert.equal(Math.round(bilanAstreinte(ASTREINTE_SOINS).appelsNuitParPersonneAn), 7);
  // Correction
  const toutes = Object.fromEntries(AFFIRMATIONS.map((a) => [a.id, a.exacte ? ('exacte' as const) : ('fausse' as const)]));
  assert.equal(corrigerAffirmations(toutes).justes, 12);
  assert.equal(corrigerAffirmations({ a1: 'fausse', a3: 'fausse' }).justes, 1);
  assert.equal(AFFIRMATIONS.filter((a) => !a.exacte).length, 5);
});
