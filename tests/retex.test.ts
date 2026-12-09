// Vérifie les calculs du chapitre 20 et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/retex.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIONS_SUIVIES,
  AGENDA_REX,
  DATE_REX_FIL_ROUGE,
  EXEMPLES_ACTIONS,
  FORMULATIONS,
  SOURCES_FIL_ROUGE,
  SOURCES_HEURE_ETE,
  budgetErreurMinutes,
  corrigerFormulations,
  decalageParis,
  dernierDimanche,
  dureeSaturationEssai,
  dureesCles,
  ecartHeures,
  evaluerAction,
  fusionner,
  heureParis,
  heureUtc,
  jourSemaine,
  joursEntre,
  lireHorodatage,
  parisVersUtc,
  partBudget,
  suiviActions,
} from '../src/lib/retex.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('jours de la semaine des dates citées', () => {
  assert.equal(jourSemaine('2026-02-16'), 'lundi'); // incident fil rouge
  assert.equal(jourSemaine('2026-02-18'), 'mercredi'); // réunion de REX
  assert.equal(jourSemaine('2026-02-19'), 'jeudi'); // A1
  assert.equal(jourSemaine('2026-02-25'), 'mercredi'); // A2
  assert.equal(jourSemaine('2026-02-27'), 'vendredi'); // A5 corrigée
  assert.equal(jourSemaine('2026-02-28'), 'samedi'); // A5 du livre
  assert.equal(jourSemaine('2026-03-13'), 'vendredi'); // A3
  assert.equal(jourSemaine('2026-03-16'), 'lundi'); // date du suivi
  assert.equal(jourSemaine('2026-03-31'), 'mardi'); // A4
  assert.equal(jourSemaine('2026-03-29'), 'dimanche'); // passage à l'heure d'été
  assert.equal(jourSemaine('2026-10-25'), 'dimanche'); // retour à l'heure d'hiver
  assert.equal(joursEntre('2026-02-16', '2026-02-18'), 2);
});

test('heure d’été 2026 : dernier dimanche de mars et d’octobre, à 01:00 UTC', () => {
  assert.equal(dernierDimanche(2026, 3), 29);
  assert.equal(dernierDimanche(2026, 10), 25);
  assert.equal(dernierDimanche(2025, 3), 30);
  assert.equal(decalageParis(Date.UTC(2026, 1, 16, 9, 30)), 60);
  assert.equal(decalageParis(Date.UTC(2026, 2, 29, 0, 59)), 60);
  assert.equal(decalageParis(Date.UTC(2026, 2, 29, 1, 0)), 120);
  assert.equal(decalageParis(Date.UTC(2026, 9, 25, 0, 59)), 120);
  assert.equal(decalageParis(Date.UTC(2026, 9, 25, 1, 0)), 60);
});

test('conversions de Paris vers UTC, heures inexistantes et ambiguës', () => {
  const hiver = parisVersUtc('2026-02-16', '10:30');
  assert.ok(hiver.ok && heureUtc(hiver.instant) === '09:30');
  const ete = parisVersUtc('2026-03-29', '03:10');
  assert.ok(ete.ok && heureUtc(ete.instant) === '01:10' && ete.decalage === 120);
  const avant = parisVersUtc('2026-03-29', '01:58');
  assert.ok(avant.ok && heureUtc(avant.instant) === '00:58');
  const trou = parisVersUtc('2026-03-29', '02:30');
  assert.ok(!trou.ok && trou.raison === 'inexistante');
  const double = parisVersUtc('2026-10-25', '02:30');
  assert.ok(!double.ok && double.raison === 'ambigue');
  assert.deepEqual(double.candidats.map(heureUtc), ['00:30', '01:30']);
  const explicite = lireHorodatage('2026-10-25T02:30:00+01:00', 'Europe/Paris');
  assert.ok(explicite.ok && heureUtc(explicite.instant) === '01:30');
  const z = lireHorodatage('2026-02-16T07:40:00Z', 'Europe/Paris');
  assert.ok(z.ok && heureParis(z.instant) === '08:40');
  assert.equal(lireHorodatage('16/02/2026 10:30', 'UTC').ok, false);
  assert.equal(parisVersUtc('2026-02-30', '10:00').ok, false);
});

test('fil rouge : fusion en UTC et durées clés', () => {
  const ev = fusionner(SOURCES_FIL_ROUGE, 'utc');
  assert.ok(ev.every((e) => e.instant !== null));
  assert.deepEqual(
    ev.slice(0, 5).map((e) => heureParis(e.instant!)),
    ['08:40', '10:30', '10:32', '10:36', '10:38'],
  );
  const d = dureesCles(ev);
  assert.equal(d.changementAvantImpact, 110); // 08:40 → 10:30 : 1 h 50
  assert.equal(d.premierSignal, 2); // courriel de 10:32
  assert.equal(d.detection, 6); // alerte de 10:36
  assert.equal(d.priseEnCharge, 2); // 10:38
  assert.equal(d.attenuation, 20); // redémarrage de 10:50, rechute à 10:55
  assert.equal(d.retablissement, 75); // 11:45 : 1 h 15
});

test('fil rouge : la fusion naïve fausse l’ordre et les durées', () => {
  const ev = fusionner(SOURCES_FIL_ROUGE, 'naif');
  const d = dureesCles(ev);
  assert.equal(d.detection, 6); // deux sources en UTC : par chance, juste
  assert.equal(d.premierSignal, 6); // le courriel du client semble arriver après l'alerte
  assert.equal(d.priseEnCharge, 62);
  assert.equal(d.retablissement, 135);
  const courriel = ev.findIndex((e) => e.jalon === 'signalement');
  const alerte = ev.findIndex((e) => e.jalon === 'detection');
  assert.ok(courriel > alerte);
});

test('nuit du passage à l’heure d’été', () => {
  const ev = fusionner(SOURCES_HEURE_ETE, 'utc');
  const note = ev.find((e) => e.horodatage.endsWith('02:30'));
  assert.ok(note && note.instant === null && note.probleme);
  assert.equal(ev[ev.length - 1], note); // les événements non datables vont en fin de liste
  const d = dureesCles(ev);
  assert.equal(d.detection, 8);
  assert.equal(d.priseEnCharge, 12);
  assert.equal(d.attenuation, 48);
  assert.equal(d.retablissement, 50);
  const naif = dureesCles(fusionner(SOURCES_HEURE_ETE, 'naif'));
  assert.equal(naif.priseEnCharge, 132); // 03:10 − 00:58 sans tenir compte des fuseaux
  assert.equal(naif.retablissement, 50);
});

test('document de REX fil rouge : impact et budget d’erreur', () => {
  assert.equal(12_000 * 1.25, 15_000);
  proche(budgetErreurMinutes(0.999, 28), 40.32, 1e-9); // février 2026
  proche(partBudget(75, 0.999, 28), 186.0, 0.1);
  proche(partBudget(70, 0.999, 28), 173.6, 0.1); // hors les 5 min de répit après le redémarrage
  assert.equal(ecartHeures('10:30', '10:36'), 6); // sonde externe
  assert.equal(ecartHeures('10:30', '10:45'), 15); // premier message
  assert.equal(ecartHeures('11:20', '11:45'), 25); // retour arrière
  assert.equal(ecartHeures('10:30', '11:15'), 45); // lien établi avec la 2.3.1
  assert.equal(ecartHeures('10:50', '10:55'), 5);
  assert.equal(ecartHeures('10:40', '11:15'), 35); // « une demi-heure plus tôt » environ
});

test('tests d’endurance et alerte mémoire', () => {
  const saturation = ecartHeures('08:40', '10:30');
  assert.equal(saturation, 110);
  assert.equal(dureeSaturationEssai(saturation, 0.25), 440); // 7 h 20 : un test d'1 h ne voit rien, un test de 8 h oui
  assert.ok(dureeSaturationEssai(saturation, 0.25) < 8 * 60);
  assert.equal(ecartHeures('08:45', '09:00'), 15); // alerte en moins de 15 min
  assert.equal(ecartHeures('09:00', '10:30'), 90); // « une heure et demie pour réagir »
  // « croissance de 10 % par heure pendant 2 h » : au plus tôt à 10:45, après la panne
  assert.equal(ecartHeures('08:45', '10:30'), 105);
  assert.ok(ecartHeures('08:45', '10:30') < 120);
});

test('agenda de la réunion : 1 h 30', () => {
  assert.equal(AGENDA_REX.reduce((s, a) => s + a.minutes, 0), 90);
  assert.equal(AGENDA_REX.length, 8);
});

test('exercice 20.9 : mesures et budget', () => {
  assert.equal(ecartHeures('09:10', '09:25'), 15); // temps de détection
  assert.equal(ecartHeures('09:25', '09:27'), 2); // prise en charge
  assert.equal(ecartHeures('09:10', '09:55'), 45); // durée
  assert.equal(ecartHeures('09:15', '09:55'), 40); // en partant des erreurs massives
  assert.equal(ecartHeures('09:18', '09:25'), 7); // ticket client resté dans la file
  assert.equal(ecartHeures('09:15', '09:25'), 10); // p95 > 2 s depuis 10 min
  assert.equal(ecartHeures('09:27', '09:42'), 15); // premier message
  assert.equal(ecartHeures('09:42', '10:12'), 30); // prochain point (annoncé « 10 h 10 au plus tard »)
  assert.equal(ecartHeures('09:35', '09:42'), 7); // décision après identification de la requête
  assert.equal(ecartHeures('09:42', '09:50'), 8); // retour arrière
  assert.equal(ecartHeures('08:55', '09:10'), 15); // déploiement → premières lenteurs
  proche(budgetErreurMinutes(0.999, 30), 43.2, 1e-9);
  proche(partBudget(45, 0.999, 30), 104.2, 0.05);
  proche(partBudget(40, 0.999, 30), 92.6, 0.05);
});

test('blâme ou facteur contributif', () => {
  assert.equal(FORMULATIONS.length, 8);
  assert.equal(FORMULATIONS.filter((f) => f.blame).length, 5);
  assert.ok(FORMULATIONS.filter((f) => f.blame).every((f) => f.reformulation));
  assert.equal(corrigerFormulations(FORMULATIONS.map((f) => f.blame)), 8);
  assert.equal(corrigerFormulations(FORMULATIONS.map(() => true)), 5);
  assert.equal(corrigerFormulations(FORMULATIONS.map(() => null)), 0);
});

test('évaluateur d’actions : exemples chargés', () => {
  const niveaux = (i: number) => evaluerAction(EXEMPLES_ACTIONS[i].action, DATE_REX_FIL_ROUGE).map((c) => c.niveau);
  assert.deepEqual(niveaux(0), ['ok', 'ok', 'ok', 'ok', 'ok']);
  assert.deepEqual(niveaux(1), ['ko', 'ok', 'ok', 'ok', 'attention']);
  assert.deepEqual(niveaux(2), ['ko', 'ko', 'ko', 'attention', 'ko']);
  assert.deepEqual(niveaux(3), ['ok', 'attention', 'attention', 'ok', 'attention']);
  const vague = evaluerAction(EXEMPLES_ACTIONS[2].action, DATE_REX_FIL_ROUGE)[0];
  assert.match(vague.message, /« rappeler… »/);
});

test('évaluateur d’actions : échéances', () => {
  const base = { ...EXEMPLES_ACTIONS[0].action };
  const ech = (e: string) => evaluerAction({ ...base, echeance: e }, DATE_REX_FIL_ROUGE)[2].niveau;
  assert.equal(ech('2026-02-18'), 'ko');
  assert.equal(ech('2026-05-20'), 'attention'); // 91 jours
  assert.equal(ech('2026-05-19'), 'ok'); // 90 jours, un mardi
  assert.equal(joursEntre('2026-02-18', '2026-05-19'), 90);
  assert.equal(ech('2026-02-29'), 'ko'); // n'existe pas en 2026
});

test('suivi des actions au lundi 16 mars 2026', () => {
  const b = suiviActions(ACTIONS_SUIVIES, '2026-03-16');
  assert.equal(b.faites, 3);
  assert.equal(b.total, 7);
  assert.deepEqual(
    b.enRetard.map((a) => [a.reference, a.retard]),
    [['REX-12-A3', 3], ['REX-12-A5', 17]],
  );
  assert.deepEqual(b.faitesNonVerifiees.map((a) => a.reference), ['REX-12-A2']);
  assert.equal(b.echues, 5);
  proche(b.tauxFaitesVerifieesEchues!, 40);
  // Au 1er avril, A4 et REX-14-A1 sont échues à leur tour
  const avril = suiviActions(ACTIONS_SUIVIES, '2026-04-01');
  assert.equal(avril.enRetard.length, 4);
  assert.equal(avril.echues, 7);
});

test('autres valeurs citées dans les pages', () => {
  assert.equal(dureeSaturationEssai(180, 0.2), 900); // 15 h (exercice de la page 3)
  assert.equal(4_800 * 1.25, 6_000); // impact un samedi (page 4)
  const budget = budgetErreurMinutes(0.999, 28);
  assert.equal(Math.floor(budget), 40);
  assert.equal(Math.round((budget % 1) * 60), 19); // 40 min 19 s
  const faits = AGENDA_REX.filter((a) => a.section === 'Faits').reduce((s, a) => s + a.minutes, 0);
  assert.equal(faits, 30); // un tiers des 90 min
  assert.equal(1 / 4, 0.25); // un serveur sur quatre
  assert.equal(((5 - 3) / 5) * 100, 40); // synthèse : 2 incidents sur 5 détectés par la supervision
  assert.equal(ecartHeures('10:32', '10:36'), 4); // le client a signalé 4 min avant l'alerte
  assert.equal(ecartHeures('09:25', '10:10') - ecartHeures('09:25', '09:55'), 15); // surveillance
});
