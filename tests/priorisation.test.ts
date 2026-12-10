// Vérifie les calculs du chapitre 18 et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/priorisation.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAS_SCRIPT,
  FILE_TICKETS,
  INCIDENTS_LIVRE,
  MAINTENANT_LIVRE,
  MATRICE,
  NIVEAUX,
  OBJECTIFS,
  abaissementsPrematures,
  budgetMensuelMin,
  corrigerTicket,
  dateHeure,
  duree,
  dureeOuvree,
  echeance,
  ecrireInstant,
  evaluerUrgence,
  formatInstant,
  hm,
  lireFeries,
  lireInstant,
  mediane,
  mesurer,
  mesurerReclassement,
  normaliserPauses,
  plusHaute,
  prioriser,
  prioriteMatrice,
  scoreFile,
  scorePondere,
  tauxRespect,
  verifierDelais,
  type Changement,
} from '../src/lib/priorisation.ts';

const d = dateHeure;

test('les jours de la semaine des exemples sont exacts', () => {
  assert.equal(formatInstant(d(2026, 2, 13, 16)), 'ven. 13/02 16:00');
  assert.equal(formatInstant(d(2026, 2, 16, 9, 30)), 'lun. 16/02 09:30');
  assert.equal(formatInstant(d(2026, 2, 18, 11)), 'mer. 18/02 11:00');
  assert.equal(formatInstant(d(2026, 5, 14)).slice(0, 4), 'jeu.'); // Ascension 2026
  assert.equal(formatInstant(d(2026, 5, 13)).slice(0, 4), 'mer.');
});

test('matrice 3 × 3 symétrique, quatre priorités', () => {
  assert.equal(prioriteMatrice('eleve', 'eleve'), 'P1');
  assert.equal(prioriteMatrice('eleve', 'faible'), 'P3');
  assert.equal(prioriteMatrice('faible', 'eleve'), 'P3');
  assert.equal(prioriteMatrice('moyen', 'faible'), 'P4');
  for (const i of NIVEAUX) for (const u of NIVEAUX) assert.equal(MATRICE[i][u], MATRICE[u][i]);
  const compte = { P1: 0, P2: 0, P3: 0, P4: 0 };
  for (const i of NIVEAUX) for (const u of NIVEAUX) compte[MATRICE[i][u]]++;
  assert.deepEqual(compte, { P1: 1, P2: 2, P3: 3, P4: 3 });
  assert.equal(plusHaute('P3', 'P1', 'P2'), 'P1');
});

test('exemples de la section impact et urgence', () => {
  // Archives des factures : impact moyen, urgence faible ; commercial avant sa démo : faible, élevée
  assert.equal(prioriteMatrice('moyen', 'faible'), 'P4');
  assert.equal(prioriteMatrice('faible', 'eleve'), 'P3');
});

test('script de priorisation : les cinq cas du livre', () => {
  const r = CAS_SCRIPT.map((c) => prioriser(c.constat));
  assert.deepEqual(
    r.map((x) => x.priorite),
    ['P1', 'P2', 'P2', 'P3', 'P4'],
  );
  assert.equal(r[1].grille, 'P3'); // fuite RH : P3 par la grille, relevée par le plancher
  assert.equal(r[1].motifs.length, 3);
  assert.equal(r[2].impact.niveau, 'moyen');
  assert.equal(r[2].urgence.motif, 'échéance métier dans 3 h');
});

test('urgence : « aucun contournement » ne vaut élevée que si les personnes sont bloquées', () => {
  const degrade = { serviceCritique: true, partUtilisateurs: 1, inutilisable: false, contournement: 'aucun' as const };
  assert.equal(evaluerUrgence(degrade).niveau, 'moyen');
  assert.equal(prioriser(degrade).priorite, 'P3');
  assert.equal(evaluerUrgence({ ...degrade, inutilisable: true }).niveau, 'eleve');
  assert.equal(prioriser({ ...degrade, inutilisable: true }).priorite, 'P1');
  // échéance dans 2 jours : moyenne ; au-delà : faible
  const base = { serviceCritique: false, partUtilisateurs: 0.01, inutilisable: true, contournement: 'acceptable' as const };
  assert.equal(evaluerUrgence({ ...base, echeanceH: 48 }).niveau, 'moyen');
  assert.equal(evaluerUrgence({ ...base, echeanceH: 49 }).niveau, 'faible');
  assert.equal(evaluerUrgence({ ...base, echeanceH: 4 }).niveau, 'eleve');
});

test('score pondéré : 100, 17 et 42 points', () => {
  assert.deepEqual(
    scorePondere({ utilisateurs: 5000, caParHeure: 15000, criticite: 'CRITICAL', contournement: false, public: true }),
    { score: 100, priorite: 'P1' },
  );
  assert.deepEqual(scorePondere({ utilisateurs: 3, criticite: 'LOW', contournement: true }), { score: 17, priorite: 'P4' });
  assert.deepEqual(scorePondere({ utilisateurs: 2, criticite: 'CRITICAL', contournement: false }), {
    score: 42,
    priorite: 'P3',
  });
  // Le directeur (VIP) gagne 5 points de plus que n'importe qui pour la même panne
  const imprimante = { utilisateurs: 1, criticite: 'LOW' as const, contournement: true };
  assert.equal(scorePondere({ ...imprimante, vip: true }).score - scorePondere(imprimante).score, 5);
});

test('objectifs : 3 jours ouvrés = 27 h, 5 jours = 45 h, 1 jour = 9 h', () => {
  assert.equal(OBJECTIFS.P3.retablissement, 27 * 60);
  assert.equal(OBJECTIFS.P4.retablissement, 45 * 60);
  assert.equal(OBJECTIFS.P4.priseEnCharge, 9 * 60);
});

test('un délai P1 de 4 h vaut plus de cinq fois le budget mensuel de 99,9 %', () => {
  const budget = budgetMensuelMin(0.999);
  assert.ok(Math.abs(budget - 43.2) < 1e-9); // 43 min 12 s
  const rapport = 240 / budget;
  assert.ok(rapport > 5 && rapport < 6, `${rapport}`);
  assert.equal(Math.round(rapport * 10) / 10, 5.6);
});

test('heures ouvrées : P3 ouvert le vendredi à 16 h, 4 h ouvrées → lundi 11 h', () => {
  const lim = echeance(d(2026, 2, 13, 16), 240, 'ouvre')!;
  assert.equal(formatInstant(lim), 'lun. 16/02 11:00');
  // Calcul naïf : vendredi 20 h
  assert.equal(formatInstant(echeance(d(2026, 2, 13, 16), 240, 'calendaire')!), 'ven. 13/02 20:00');
  assert.equal(dureeOuvree(d(2026, 2, 13, 16), d(2026, 2, 16, 11)), 240);
});

test('jour férié : P3 ouvert la veille de l’Ascension 2026 à 16 h', () => {
  const feries = lireFeries('2026-05-14, 2026-05-25 ; n’importe quoi');
  assert.deepEqual(feries, ['2026-05-14', '2026-05-25']);
  assert.equal(formatInstant(echeance(d(2026, 5, 13, 16), 240, 'ouvre')!), 'jeu. 14/05 11:00');
  assert.equal(formatInstant(echeance(d(2026, 5, 13, 16), 240, 'ouvre', [], feries)!), 'ven. 15/05 11:00');
});

test('RAID 5 vendredi 17 h en P3 : rétablissement attendu au plus tard mercredi 17 h', () => {
  assert.equal(formatInstant(echeance(d(2026, 2, 20, 17), OBJECTIFS.P3.retablissement, 'ouvre')!), 'mer. 25/02 17:00');
});

test('script delais.py : sorties du livre', () => {
  const lignes = INCIDENTS_LIVRE.map(({ nom, inc }) => {
    const v = verifierDelais(inc, MAINTENANT_LIVRE);
    return [nom, hm(v.priseEnCharge.minutes), v.priseEnCharge.respecte, hm(v.retablissement.minutes), v.retablissement.respecte, v.retablissement.enCours];
  });
  assert.deepEqual(lignes, [
    ['INC-201 (P1)', '0 h 10', true, '2 h 03', true, false],
    ['INC-202 (P3)', '2 h 30', true, '17 h 00', true, false],
    ['INC-203 (P2)', '0 h 20', true, '25 h 00', false, true],
  ]);
});

test('vérifications à la main du livre', () => {
  const [i201, i202] = INCIDENTS_LIVRE.map((x) => x.inc);
  // INC-201 mesuré depuis l'ouverture : 1 h 45, soit 18 min de panne perdues
  const v = verifierDelais(i201, MAINTENANT_LIVRE, { depart: 'ouverture' });
  assert.equal(hm(v.retablissement.minutes), '1 h 45');
  // INC-202 : plus de 65 h calendaires avant la prise en charge
  assert.equal(mesurer(i202.ouverture, i202.priseEnCharge!, 'calendaire'), 65.5 * 60);
  // 22 h ouvrées brutes, 5 h de pause
  assert.equal(dureeOuvree(i202.ouverture, i202.retabli!), 22 * 60);
  assert.equal(dureeOuvree(d(2026, 2, 16, 14), d(2026, 2, 17, 10)), 5 * 60);
  // Échéance de rétablissement d'INC-202 : 2 h ven. + 5 h lun. (pause dès 14 h) + 8 h mar. (dès 10 h) + 9 h mer. + 3 h jeu.
  const v202 = verifierDelais(i202, MAINTENANT_LIVRE);
  assert.equal(formatInstant(v202.retablissement.limite!), 'jeu. 19/02 12:00');
});

test('pauses : hors intervalle, elles ne retranchent ni n’ajoutent rien ; pas de double compte', () => {
  const a = d(2026, 2, 16, 10);
  const b = d(2026, 2, 16, 12);
  // Pause postérieure à la fin : le script du livre ajoutait 1 h en décompte 24 h/24
  assert.equal(duree(a, b, 'calendaire', [[d(2026, 2, 16, 14), d(2026, 2, 16, 15)]]), 120);
  // Deux pauses qui se chevauchent : 10:30-11:00 et 10:45-11:15 → 45 min
  const p: [Date, Date][] = [
    [d(2026, 2, 16, 10, 30), d(2026, 2, 16, 11)],
    [d(2026, 2, 16, 10, 45), d(2026, 2, 16, 11, 15)],
  ];
  assert.equal(normaliserPauses(p, a, b).length, 1);
  assert.equal(duree(a, b, 'calendaire', p), 75);
});

test('reclassement : P3 à 9 h, P1 à 10 h, rétabli à 13 h 40', () => {
  const h: Changement[] = [
    { instant: d(2026, 2, 16, 9), priorite: 'P3' },
    { instant: d(2026, 2, 16, 10), priorite: 'P1' },
  ];
  const r = d(2026, 2, 16, 13, 40);
  const ph = mesurerReclassement(h, r, 'plus-haute');
  assert.deepEqual([ph.priorite, hm(ph.minutes), ph.respecte], ['P1', '4 h 40', false]);
  const rel = mesurerReclassement(h, r, 'relance');
  assert.deepEqual([rel.priorite, hm(rel.minutes), rel.respecte], ['P1', '3 h 40', true]);
});

test('reclassement : P1 abaissé à P3 à la 3e heure, rétabli à 16 h 30', () => {
  const h: Changement[] = [
    { instant: d(2026, 2, 16, 10), priorite: 'P1' },
    { instant: d(2026, 2, 16, 13), priorite: 'P3' },
  ];
  const r = d(2026, 2, 16, 16, 30);
  const ph = mesurerReclassement(h, r, 'plus-haute');
  assert.deepEqual([ph.priorite, hm(ph.minutes), ph.respecte], ['P1', '6 h 30', false]);
  const fin = mesurerReclassement(h, r, 'finale');
  assert.deepEqual([fin.priorite, hm(fin.minutes), fin.respecte], ['P3', '6 h 30', true]);
  assert.equal(abaissementsPrematures(h, r).length, 1);
  // Abaisser 45 min après un rétablissement stable : rien à signaler ; 20 min après : trop tôt
  assert.equal(abaissementsPrematures([h[0], { instant: d(2026, 2, 16, 17, 15), priorite: 'P3' }], r).length, 0);
  assert.equal(abaissementsPrematures([h[0], { instant: d(2026, 2, 16, 16, 50), priorite: 'P3' }], r).length, 1);
});

test('taux de respect : 96 % dans les deux équipes, pires cas très différents', () => {
  const dansLesTemps = Array.from({ length: 24 }, (_, i) => 60 + i * 5); // 1 h à 2 h 55
  const a = [...dansLesTemps, 245]; // 4 h 05
  const b = [...dansLesTemps, 72 * 60]; // 3 jours
  assert.equal(tauxRespect(a, 240), 0.96);
  assert.equal(tauxRespect(b, 240), 0.96);
  assert.equal(mediane(a), mediane(b));
  assert.equal(hm(mediane(a)), '2 h 00');
  assert.equal(hm(Math.max(...a)), '4 h 05');
  assert.equal(hm(Math.max(...b)), '72 h 00');
});

test('file de tickets : corrections cohérentes avec la matrice', () => {
  for (const t of FILE_TICKETS) {
    assert.equal(prioriteMatrice(t.impact, t.urgence), t.priorites[0], t.id);
    for (const u of t.urgencesAdmises ?? []) assert.ok(t.priorites.includes(prioriteMatrice(t.impact, u)), t.id);
    assert.ok(corrigerTicket(t, { impact: t.impact, urgence: t.urgence, priorite: t.priorites[0] }).coherente);
  }
  const c = corrigerTicket(FILE_TICKETS[1], { impact: 'eleve', urgence: 'faible', priorite: 'P1' });
  assert.deepEqual([c.impactOk, c.prioriteOk, c.coherente, c.grille], [false, false, false, 'P3']);
  const parfait = FILE_TICKETS.map((t) => ({ impact: t.impact, urgence: t.urgence, priorite: t.priorites[0] }));
  assert.equal(scoreFile(FILE_TICKETS, parfait), FILE_TICKETS.length);
  assert.equal(FILE_TICKETS.length, 8);
});

test('lecture et écriture des champs date-heure', () => {
  const x = lireInstant('2026-02-13T16:00')!;
  assert.equal(formatInstant(x), 'ven. 13/02 16:00');
  assert.equal(ecrireInstant(x), '2026-02-13T16:00');
  assert.equal(lireInstant(''), null);
  assert.equal(lireInstant('13/02/2026'), null);
  assert.equal(hm(-5), '−0 h 05');
});

test('page 2 : messagerie lente pour 40 %, puis lenteur qui s’étend ; P1 avec contournement', () => {
  const messagerie = { serviceCritique: true, partUtilisateurs: 0.4, inutilisable: false, contournement: 'aucun' as const };
  const r = prioriser(messagerie);
  assert.deepEqual([r.impact.niveau, r.urgence.niveau, r.priorite], ['moyen', 'moyen', 'P3']);
  assert.equal(prioriser({ ...messagerie, aggravation: true }).priorite, 'P2');
  // Paie lente sans échéance : P3 ; site arrêté avec contournement coûteux : P2, acceptable : P3
  assert.equal(prioriser({ ...CAS_SCRIPT[2].constat, echeanceH: null }).priorite, 'P3');
  const site = CAS_SCRIPT[0].constat;
  assert.equal(prioriser({ ...site, contournement: 'couteux' }).priorite, 'P2');
  assert.equal(prioriser({ ...site, contournement: 'acceptable' }).priorite, 'P3');
});

test('page 3 : panne totale le samedi à 20 h d’un service de semaine', () => {
  const samedi = d(2026, 2, 21, 20);
  assert.equal(formatInstant(samedi).slice(0, 4), 'sam.');
  const lundi8h = d(2026, 2, 23, 8);
  const echeanceH = mesurer(samedi, lundi8h, 'calendaire') / 60;
  assert.equal(echeanceH, 36);
  const r = prioriser({ serviceCritique: true, partUtilisateurs: 1, inutilisable: true, contournement: 'aucun', echeanceH });
  // Personne n'est bloqué maintenant : sans utilisateurs, l'urgence vient de l'échéance
  const sansUtilisateurs = prioriser({ serviceCritique: true, partUtilisateurs: 1, inutilisable: true, contournement: 'acceptable', echeanceH });
  assert.equal(r.impact.niveau, 'eleve');
  assert.equal(sansUtilisateurs.urgence.niveau, 'moyen');
  assert.equal(sansUtilisateurs.priorite, 'P2');
  assert.equal(formatInstant(echeance(samedi, OBJECTIFS.P2.retablissement, 'calendaire')!), 'dim. 22/02 20:00');
});

test('page 3 : rechute, abaissement au plus tôt 30 min après le retour', () => {
  const h: Changement[] = [
    { instant: d(2026, 2, 16, 10, 30), priorite: 'P1' },
    { instant: d(2026, 2, 16, 10, 52), priorite: 'P3' },
  ];
  assert.equal(abaissementsPrematures(h, d(2026, 2, 16, 10, 50)).length, 1);
  assert.equal(abaissementsPrematures([h[0], { instant: d(2026, 2, 16, 11, 20), priorite: 'P3' }], d(2026, 2, 16, 10, 50)).length, 0);
});

test('page 5 : P3 ouvert le jeudi 19 février à 16 h 30, échéance de rétablissement', () => {
  const ouv = d(2026, 2, 19, 16, 30);
  assert.equal(formatInstant(ouv).slice(0, 4), 'jeu.');
  assert.equal(formatInstant(echeance(ouv, OBJECTIFS.P3.retablissement, 'ouvre')!), 'mar. 24/02 16:30');
  assert.equal(formatInstant(echeance(ouv, OBJECTIFS.P3.retablissement, 'calendaire')!), 'ven. 20/02 19:30');
  // Lundi férié : le P3 du vendredi 16 h est pris en charge le mardi à 11 h
  assert.equal(formatInstant(echeance(d(2026, 2, 13, 16), 240, 'ouvre', [], ['2026-02-16'])!), 'mar. 17/02 11:00');
});

test('exercice : T1 relevé, RAID 5 sans redondance pendant 5 jours au pire', () => {
  const t1 = prioriser({ serviceCritique: true, partUtilisateurs: 0.7, inutilisable: true, contournement: 'aucun', aggravation: true });
  assert.equal(t1.priorite, 'P1');
  const ouv = d(2026, 2, 20, 17);
  const lim = echeance(ouv, OBJECTIFS.P3.retablissement, 'ouvre')!;
  assert.equal(mesurer(ouv, lim, 'calendaire') / (24 * 60), 5);
  assert.equal(prioriteMatrice('faible', 'eleve'), 'P3');
});
