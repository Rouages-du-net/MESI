// Vérifie les calculs du chapitre 17 et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/cycle-incident.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAS_TRI,
  FIN_MARS,
  JOURNAL_MARS,
  JOURNAL_MARS_OUVERT,
  NATURES,
  ajouterHeures,
  ajouterUnMois,
  corrigerTri,
  decider,
  dureeSubieMinimale,
  echeancesNotification,
  estWeekEnd,
  formatDateHeure,
  indicateurs,
  indisponibiliteMaxMin,
  lireDateHeure,
  lireJournal,
  mediane,
  minutesEntre,
  moyenne,
  priseEnChargeAvecEscalade,
  semainesAstreinteParAn,
  versChampDateHeure,
  type Situation,
} from '../src/lib/cycle-incident.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);
const t = (s: string) => {
  const v = lireDateHeure(s);
  assert.ok(!Number.isNaN(v), `date illisible : ${s}`);
  return v;
};

test('trieur : neuf cas, natures connues, correction', () => {
  assert.equal(CAS_TRI.length, 9);
  const cles = NATURES.map((n) => n.cle);
  for (const c of CAS_TRI) assert.ok(cles.includes(c.attendu), c.id);
  assert.equal(new Set(CAS_TRI.map((c) => c.id)).size, CAS_TRI.length);
  const toutJuste = Object.fromEntries(CAS_TRI.map((c) => [c.id, c.attendu]));
  assert.equal(corrigerTri(toutJuste).justes, 9);
  const r = corrigerTri({ droits: 'demande', 'disque-lundi': 'incident', repartiteur: '' });
  assert.equal(r.justes, 1);
  assert.equal(r.repondues, 2);
  assert.equal(r.total, 9);
  // Les cinq situations de l'exercice 17.1 du livre
  assert.equal(CAS_TRI.find((c) => c.id === 'disque-lundi')?.attendu, 'incident-et-probleme');
  assert.equal(CAS_TRI.find((c) => c.id === 'repartiteur')?.attendu, 'incident');
  assert.equal(CAS_TRI.find((c) => c.id === 'hameconnage')?.attendu, 'incident-securite');
});

test('dates murales : lecture, jours de la semaine, mois calendaire', () => {
  assert.ok(Number.isNaN(lireDateHeure('2026-02-31 10:00')));
  assert.ok(Number.isNaN(lireDateHeure('2026-02-16 25:00')));
  assert.ok(Number.isNaN(lireDateHeure('16/02/2026 10:00')));
  assert.equal(lireDateHeure('2026-02-16T10:30'), lireDateHeure('2026-02-16 10:30'));
  // Le fil rouge tombe bien un lundi ; la passation du 7 mars 2026 est un samedi
  assert.equal(formatDateHeure(t('2026-02-16 10:30')), 'lundi 16 février 2026 à 10:30');
  assert.ok(formatDateHeure(t('2026-03-07 02:00')).startsWith('samedi'));
  // Journal de mars : 2 lundi, 9 lundi, 14 samedi (nuit), 19 jeudi, 27 vendredi
  assert.ok(formatDateHeure(t('2026-03-02 09:10')).startsWith('lundi'));
  assert.ok(formatDateHeure(t('2026-03-09 14:00')).startsWith('lundi'));
  assert.ok(formatDateHeure(t('2026-03-14 03:12')).startsWith('samedi'));
  assert.ok(formatDateHeure(t('2026-03-19 11:00')).startsWith('jeudi'));
  assert.ok(formatDateHeure(t('2026-03-27 16:30')).startsWith('vendredi'));
  assert.equal(versChampDateHeure(t('2026-03-09 07:05')), '2026-03-09T07:05');
  assert.equal(formatDateHeure(ajouterUnMois(t('2026-01-31 12:00'))), 'samedi 28 février 2026 à 12:00');
  assert.equal(formatDateHeure(ajouterUnMois(t('2026-12-15 08:00'))), 'vendredi 15 janvier 2027 à 08:00');
  assert.equal(minutesEntre(t('2026-03-14 23:50'), t('2026-03-15 00:20')), 30);
});

test('fil rouge INC-2026-02-16-001 : délais du ticket', () => {
  const impact = t('2026-02-16 10:30');
  assert.equal(minutesEntre(impact, t('2026-02-16 10:32')), 2); // détection par l'utilisateur
  assert.equal(minutesEntre(impact, t('2026-02-16 10:36')), 6); // alerte de la sonde : au-delà des 5 min visées
  assert.equal(minutesEntre(impact, t('2026-02-16 11:45')), 75); // 1 h 15 jusqu'au rétablissement définitif
  // Indisponibilité effective : 10:30-10:50 puis 10:55-11:45
  assert.equal(minutesEntre(impact, t('2026-02-16 10:50')) + minutesEntre(t('2026-02-16 10:55'), t('2026-02-16 11:45')), 70);
  // Question « qu'est-ce qui a changé ? » posée à 10:40 au lieu du lien établi à 11:15
  assert.equal(minutesEntre(t('2026-02-16 10:40'), t('2026-02-16 11:15')), 35);
  // Déploiement à 08:40, premières erreurs à 10:30
  assert.equal(minutesEntre(t('2026-02-16 08:40'), impact), 110);
});

test('notifications : vendredi 6 mars 2026 à 17:30', () => {
  const c = t('2026-03-06 17:30');
  assert.ok(formatDateHeure(c).startsWith('vendredi'));
  const e = echeancesNotification({ connaissance: c, regimes: ['rgpd', 'nis2', 'assurance'] });
  const trouve = (quoi: string) => e.find((x) => x.quoi.startsWith(quoi))!;
  assert.equal(e[0].limite, null); // « dans les meilleurs délais » en tête
  assert.equal(formatDateHeure(trouve('Alerte précoce').limite!), 'samedi 7 mars 2026 à 17:30');
  assert.equal(formatDateHeure(trouve('Notification d’incident').limite!), 'lundi 9 mars 2026 à 17:30');
  assert.equal(formatDateHeure(trouve('Notification de la violation').limite!), 'lundi 9 mars 2026 à 17:30');
  assert.equal(formatDateHeure(trouve('Dépôt de plainte').limite!), 'lundi 9 mars 2026 à 17:30');
  assert.equal(formatDateHeure(trouve('Rapport final').limite!), 'jeudi 9 avril 2026 à 17:30');
  assert.ok(estWeekEnd(trouve('Alerte précoce').limite!));
  // Ordre chronologique
  const limites = e.map((x) => x.limite ?? -Infinity);
  assert.deepEqual(limites, [...limites].sort((a, b) => a - b));
  // Le rapport final NIS 2 part de la notification réellement envoyée
  const avance = echeancesNotification({ connaissance: c, regimes: ['nis2'], notificationNis2: t('2026-03-08 10:00') });
  assert.equal(formatDateHeure(avance.find((x) => x.quoi === 'Rapport final')!.limite!), 'mercredi 8 avril 2026 à 10:00');
});

test('notifications DORA : 4 h après la classification, au plus tard 24 h après la connaissance', () => {
  const c = t('2026-03-06 17:30');
  const tot = echeancesNotification({ connaissance: c, regimes: ['dora'], classificationDora: ajouterHeures(c, 2) });
  assert.equal(formatDateHeure(tot[0].limite!), 'vendredi 6 mars 2026 à 23:30');
  assert.equal(formatDateHeure(tot[1].limite!), 'lundi 9 mars 2026 à 23:30');
  assert.equal(formatDateHeure(tot[2].limite!), 'jeudi 9 avril 2026 à 23:30');
  const tard = echeancesNotification({ connaissance: c, regimes: ['dora'], classificationDora: ajouterHeures(c, 22) });
  assert.equal(formatDateHeure(tard[0].limite!), 'samedi 7 mars 2026 à 17:30'); // et non 22 + 4 = 26 h
});

test('incident majeur : critères et escalades', () => {
  const base: Situation = {
    symptome: 'oui', serviceCritique: false, partUtilisateurs: 0.2, siteEntier: false, donnees: false,
    securite: false, priorite: 'P3', dureeMin: 10, piste: true, publicVisible: false, douteCritere: false,
  };
  assert.equal(decider({ ...base, symptome: 'non' }).niveau, 'fausse-alerte');
  assert.equal(decider(base).niveau, 'incident');
  assert.equal(decider({ ...base, symptome: 'doute' }).niveau, 'incident');
  assert.equal(decider({ ...base, partUtilisateurs: 0.5 }).niveau, 'incident'); // « plus de la moitié »
  assert.equal(decider({ ...base, partUtilisateurs: 0.6 }).niveau, 'majeur');
  assert.equal(decider({ ...base, douteCritere: true }).niveau, 'majeur');
  assert.equal(decider({ ...base, priorite: 'P2', dureeMin: 119 }).niveau, 'incident');
  assert.equal(decider({ ...base, priorite: 'P2', dureeMin: 120 }).niveau, 'majeur');
  // Fil rouge à 10:40 : portail critique, tous les utilisateurs
  const filRouge = decider({ ...base, serviceCritique: true, partUtilisateurs: 1, priorite: 'P1', dureeMin: 10, piste: false });
  assert.equal(filRouge.niveau, 'majeur');
  assert.equal(filRouge.criteres.length, 2);
  assert.equal(filRouge.escalades.length, 0);
  assert.equal(decider({ ...base, priorite: 'P1', dureeMin: 30, piste: false }).escalades.length, 1);
  assert.equal(decider({ ...base, priorite: 'P1', dureeMin: 30, piste: true }).escalades.length, 0);
  assert.equal(decider({ ...base, priorite: 'P1', dureeMin: 120, piste: true }).escalades.length, 1);
});

test('astreinte', () => {
  proche(semainesAstreinteParAn(3), 17.33, 0.01); // « environ 17 semaines »
  proche(semainesAstreinteParAn(6), 8.67, 0.01); // « environ 9 »
  assert.equal(priseEnChargeAvecEscalade(10, 1, 4), 14); // primaire muet, secondaire en 4 min
  assert.equal(priseEnChargeAvecEscalade(10, 0, 3), 3);
  proche(indisponibiliteMaxMin(0.9999, 30), 4.32, 1e-9); // 99,99 % sur 30 jours : environ 4 min 20 s
});

test('indicateurs : journal de mars (sortie du script du livre)', () => {
  const { incidents, erreurs } = lireJournal(JOURNAL_MARS);
  assert.deepEqual(erreurs, []);
  assert.equal(incidents.length, 5);
  const i = indicateurs(incidents, { depart: 'impact', ouverts: 'exclure' });
  proche(i.mttd, 12);
  proche(i.mtta, 6.2);
  proche(i.mttr, 48.2);
  assert.equal(i.medianeMttr, 55);
  assert.equal(i.pireMttr, 88);
  assert.deepEqual(i.durees.map((d) => d.minutes), [55, 20, 88, 70, 8]);
  assert.deepEqual(i.pireDetection, { id: 'INC-104', minutes: 40 });
  assert.deepEqual(i.pirePriseEnCharge, { id: 'INC-103', minutes: 17 });
  const d = indicateurs(incidents, { depart: 'detection', ouverts: 'exclure' });
  proche(d.mttr, 36.2);
  proche(i.mttr - d.mttr, i.mttd); // l'écart est exactement le MTTD
  // Sans INC-104, le MTTD tombe à 5 min
  proche(moyenne([15, 2, 2, 1]), 5);
});

test('indicateurs : incident ouvert', () => {
  const { incidents, erreurs } = lireJournal(JOURNAL_MARS_OUVERT);
  assert.deepEqual(erreurs, []);
  assert.equal(incidents.length, 6);
  const exclu = indicateurs(incidents, { depart: 'impact', ouverts: 'exclure' });
  assert.equal(exclu.n, 5);
  assert.equal(exclu.ouverts, 1);
  proche(exclu.mttr, 48.2);
  proche(exclu.mttd, 25); // l'incident ouvert compte pour la détection : (60 + 90) / 6
  const compte = indicateurs(incidents, { depart: 'impact', ouverts: 'jusqua-fin', finPeriode: FIN_MARS });
  assert.equal(compte.n, 6);
  assert.equal(compte.durees[5].minutes, 959); // 08:00 → 23:59
  proche(compte.mttr, (241 + 959) / 6);
  proche(compte.mttr, 200);
  assert.equal(compte.medianeMttr, 62.5);
});

test('lecture du journal : erreurs signalées', () => {
  const r = lireJournal('A ; 2026-03-02 09:10 ; 09:05 ; 09:29 ; 10:05\nB ; 2026-03-02 09:10 ; 9h25 ; 09:29 ; 10:05\nC ; x\n# commentaire\n\nD ; 2026-03-02 23:50 ; 2026-03-03 00:05 ; 00:10 ; 00:40');
  assert.equal(r.erreurs.length, 3);
  assert.deepEqual(r.erreurs.map((e) => e.ligne), [1, 2, 3]);
  assert.equal(r.incidents.length, 1);
  assert.equal(minutesEntre(r.incidents[0].impact, r.incidents[0].retablissement!), 50);
});

test('statistiques et exercice 17.2', () => {
  assert.equal(mediane([8, 20, 55, 70, 88]), 55);
  assert.equal(mediane([1, 2, 2, 115]), 2);
  assert.ok(Number.isNaN(moyenne([])));
  assert.equal(25 + 35, 60); // incidents signalés par les utilisateurs : au moins une heure
  assert.equal(dureeSubieMinimale(25, 0.6, 35), 46);
  // « un incident de 8 heures parmi dix incidents de 10 minutes : plus de 50 minutes »
  proche(moyenne([480, ...Array(10).fill(10)]), 580 / 11);
  assert.ok(moyenne([480, ...Array(10).fill(10)]) > 50);
  assert.equal(mediane([480, ...Array(10).fill(10)]), 10);
});

test('quiz NIS 2 : distracteurs datés', () => {
  // « un mois après la prise de connaissance » : lundi 6 avril 2026 à 17:30
  assert.equal(formatDateHeure(ajouterUnMois(t('2026-03-06 17:30'))), 'lundi 6 avril 2026 à 17:30');
  // passation de 22:00 à 01:55 : près de quatre heures
  assert.equal(minutesEntre(t('2026-03-06 22:00'), t('2026-03-07 01:55')), 235);
  // le courriel de 10:32 attend 4 minutes avant le ticket de 10:36
  assert.equal(minutesEntre(t('2026-02-16 10:32'), t('2026-02-16 10:36')), 4);
});

test('notifications DORA : classification plus de 24 h après la connaissance (art. 5 § 2)', () => {
  const c = t('2026-03-06 17:30');
  const tard = echeancesNotification({ connaissance: c, regimes: ['dora'], classificationDora: ajouterHeures(c, 30) });
  const initiale = tard.find((x) => x.quoi === 'Notification initiale')!.limite!;
  assert.equal(formatDateHeure(initiale), 'dimanche 8 mars 2026 à 03:30');
  assert.ok(initiale > ajouterHeures(c, 30));
});
