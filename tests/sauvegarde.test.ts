// Vérifie les calculs de la partie III et chaque valeur chiffrée citée dans ses pages.
// Lancer : npm test (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  alertesSauvegarde,
  appliquerRetention,
  bilanType,
  debitReseauMoS,
  dureeTransfertH,
  etapesReprise,
  evaluer32110,
  formatHeures,
  perteMaxH,
  pointsGfsClassique,
  sauvegardesQuotidiennes,
  semaineIso,
  totalH,
  type Copie,
  type EtatNuit,
} from '../src/lib/sauvegarde.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

const jour = (d: Date) => d.toISOString().slice(0, 10);

test('types de sauvegarde (chapitre 9, comparateur)', () => {
  // 800 Go, 2 Go modifiés par jour, restauration du jeudi (jour 4 après la complète du dimanche)
  const complete = bilanType('complete', 800, 2, 4);
  const incr = bilanType('incrementale', 800, 2, 4);
  const diff = bilanType('differentielle', 800, 2, 4);
  assert.equal(complete.stockeCycle, 4000);
  assert.equal(complete.jeuxARestaurer, 1);
  assert.equal(incr.copieLeJour, 2);
  assert.equal(incr.stockeCycle, 808);
  assert.equal(incr.jeuxARestaurer, 5);
  assert.equal(diff.copieLeJour, 8);
  assert.equal(diff.stockeCycle, 820); // 800 + 2 + 4 + 6 + 8
  assert.equal(diff.jeuxARestaurer, 2);
  assert.equal(diff.volumeARestaurer, 808);
  // Le jour de la complète, les trois sont identiques
  for (const t of ['complete', 'incrementale', 'differentielle'] as const) {
    const b = bilanType(t, 800, 2, 0);
    assert.equal(b.copieLeJour, 800);
    assert.equal(b.jeuxARestaurer, 1);
  }
  // La différentielle ne dépasse jamais le volume total
  assert.equal(bilanType('differentielle', 10, 4, 6).copieLeJour, 10);
  assert.throws(() => bilanType('complete', 0, 1, 1), RangeError);
  assert.throws(() => bilanType('complete', 10, 1, 1.5), RangeError);
});

test('semaine ISO, comme restic', () => {
  assert.equal(semaineIso(new Date(Date.UTC(2021, 0, 3))), 202053); // dimanche 3 janvier 2021
  assert.equal(semaineIso(new Date(Date.UTC(2021, 0, 4))), 202101); // lundi
  assert.equal(semaineIso(new Date(Date.UTC(2024, 11, 30))), 202501); // lundi 30 décembre 2024
  assert.equal(semaineIso(new Date(Date.UTC(2026, 0, 1))), 202601); // jeudi 1er janvier 2026
  assert.equal(semaineIso(new Date(Date.UTC(2026, 11, 6))), 202649); // dimanche 6 décembre 2026
  assert.equal(semaineIso(new Date(Date.UTC(2026, 11, 7))), 202650); // lundi 7 décembre 2026
});

test('rétention GFS (chapitre 9, simulateur) : mêmes points que restic forget 0.16', () => {
  // Une sauvegarde par nuit à 1 h 30, jusqu'au mercredi 9 décembre 2026.
  // Résultats comparés à « restic forget --dry-run » sur 404 instantanés datés avec --time.
  const fin = new Date(Date.UTC(2026, 11, 9, 1, 30));
  const inst = sauvegardesQuotidiennes(fin, 3 * 365);
  const p = { quotidiennes: 7, hebdomadaires: 4, mensuelles: 12 };
  assert.equal(pointsGfsClassique(p), 23);
  const g = appliquerRetention(inst, p);
  assert.equal(g.length, 20);
  assert.deepEqual(g.map((x) => jour(x.date)).sort(), [
    '2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-30',
    '2026-07-31', '2026-08-31', '2026-09-30', '2026-10-31', '2026-11-22', '2026-11-29',
    '2026-11-30', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07',
    '2026-12-08', '2026-12-09',
  ]);
  // Le point le plus ancien n'a que 312 jours : 12 mensuelles comptent le mois en cours.
  proche((fin.getTime() - g.at(-1)!.date.getTime()) / 86400000, 312);
  // Avec 13 mensuelles, les douze mois écoulés ont chacun leur point (le plus ancien a 343 jours).
  const g13 = appliquerRetention(inst, { ...p, mensuelles: 13 });
  assert.equal(g13.length, 21);
  assert.equal(jour(g13.at(-1)!.date), '2025-12-31');
  // Autres politiques vérifiées contre restic
  assert.equal(appliquerRetention(inst, { quotidiennes: 7, hebdomadaires: 0, mensuelles: 0 }).length, 7);
  assert.deepEqual(
    appliquerRetention(inst, { quotidiennes: 0, hebdomadaires: 4, mensuelles: 0 }).map((x) => jour(x.date)),
    ['2026-12-09', '2026-12-06', '2026-11-29', '2026-11-22'],
  );
  assert.equal(appliquerRetention(inst, { quotidiennes: 14, hebdomadaires: 8, mensuelles: 6 }).length, 23);
  assert.equal(appliquerRetention(inst, { quotidiennes: 30, hebdomadaires: 12, mensuelles: 13 }).length, 48);
  // Une seule annuelle n'ajoute rien : c'est la sauvegarde d'aujourd'hui.
  assert.equal(appliquerRetention(inst, { ...p, annuelles: 1 }).length, 20);
  // Deux annuelles : le dernier instantané de 2025 (31 décembre), déjà gardé par les 13 mensuelles
  const ga = appliquerRetention(inst, { ...p, annuelles: 2 });
  assert.ok(ga.some((x) => jour(x.date) === '2025-12-31' && x.raisons.includes('annee')));
});

test('objectifs de reprise (chapitre 10) : exemple du livre', () => {
  const debit = debitReseauMoS(1);
  assert.equal(debit, 100);
  proche(dureeTransfertH(2000, debit), 5.5556, 1e-4);
  const etapes = etapesReprise({
    detectionH: 0.5,
    decisionH: 1,
    preparationH: 2,
    volumeGo: 2000,
    debitMoS: debit,
    rechargementH: 0,
    verificationH: 1.5,
  });
  proche(totalH(etapes), 10.5556, 1e-4);
  assert.equal(formatHeures(totalH(etapes)), '10 h 33 min');
  assert.equal(perteMaxH(24, 2, 1), 27);
  // La copie ne représente qu'environ la moitié du temps
  proche(etapes[3].heures / totalH(etapes), 0.526, 1e-3);
});

test('objectifs de reprise (chapitre 10) : exercice de la boutique en ligne', () => {
  const debit = debitReseauMoS(1);
  const copie = dureeTransfertH(500, debit);
  proche(copie, 1.389, 1e-3);
  proche(perteMaxH(24, 1.5, copie), 26.889, 1e-3); // « environ 27 heures »
  const rto = totalH(
    etapesReprise({
      detectionH: 0.5,
      decisionH: 0.5,
      preparationH: 1,
      volumeGo: 500,
      debitMoS: debit,
      rechargementH: 2,
      verificationH: 1,
    }),
  );
  proche(rto, 6.389, 1e-3); // « 6,4 heures »
  assert.equal(formatHeures(rto), '6 h 23 min');
  // Après correction : copie locale à 10 Gbit/s, journaux archivés toutes les 5 minutes
  const apres = totalH(
    etapesReprise({
      detectionH: 0.5,
      decisionH: 0.5,
      preparationH: 0.5,
      volumeGo: 500,
      debitMoS: debitReseauMoS(10),
      rechargementH: 0.5,
      verificationH: 1,
    }),
  );
  proche(apres, 3.139, 1e-3);
  assert.equal(formatHeures(perteMaxH(0.08, 0, 0)), '5 min');
});

test('plan de reprise (chapitre 12) : restaurer 2 To à 250 Mo/s', () => {
  proche(dureeTransfertH(2000, 250), 2.222, 1e-3); // « un peu plus de 2 h »
});

test('formatHeures', () => {
  assert.equal(formatHeures(0.5), '30 min');
  assert.equal(formatHeures(1), '1 h');
  assert.equal(formatHeures(27), '27 h');
  assert.equal(formatHeures(72), '3 j');
  assert.equal(formatHeures(Infinity), '∞');
});

const P = (support: string, lieu: string): Copie => ({
  nom: 'Production', support, lieu, immuable: false, memesComptesQueProduction: true, verifiee: true, production: true,
});
const S = (nom: string, support: string, lieu: string, o: Partial<Copie> = {}): Copie => ({
  nom, support, lieu, immuable: false, memesComptesQueProduction: true, verifiee: true, ...o,
});
const respectes = (c: Copie[]) => evaluer32110(c).filter((k) => k.respecte).map((k) => k.code);

test('règle 3-2-1-1-0 (chapitre 9, vérificateur)', () => {
  // Le cabinet : disque USB branché en permanence, jamais testé
  assert.deepEqual(respectes([P('Disque du serveur', 'Bureaux'), S('USB', 'Disque USB', 'Bureaux', { verifiee: false })]), ['2']);
  // NAS et stockage objet sans verrouillage : 3-2-1 oui, le second « 1 » non
  assert.deepEqual(
    respectes([P('Disque du serveur', 'Bureaux'), S('NAS', 'NAS', 'Bureaux'), S('Objet', 'Stockage objet', 'Autre région (nuage)')]),
    ['3', '2', '1', '0'],
  );
  // Verrouillage, mais avec les comptes de la production : ne compte pas
  assert.ok(
    !respectes([P('Disque du serveur', 'Bureaux'), S('Objet', 'Stockage objet', 'Autre région (nuage)', { immuable: true })]).includes('1bis'),
  );
  // Hors ligne (bande éjectée) : aucun compte ne l'atteint, elle compte même avec les comptes de la production
  assert.ok(respectes([P('Disque du serveur', 'Bureaux'), S('Bande', 'Bande', 'Bureaux', { horsLigne: true })]).includes('1bis'));
  // La stratégie proposée : tout est respecté
  assert.deepEqual(
    respectes([
      P('Disque du serveur', 'Bureaux'),
      S('NAS', 'NAS', 'Bureaux', { memesComptesQueProduction: false }),
      S('Objet', 'Stockage objet', 'Autre région (nuage)', { immuable: true, memesComptesQueProduction: false }),
    ]),
    ['3', '2', '1', '1bis', '0'],
  );
});

test('alertes de sauvegarde (chapitre 11, simulateur)', () => {
  const disparue: EtatNuit[] = ['ok', 'ok', 'ok', 'ok', 'absente', 'absente', 'absente', 'absente', 'absente', 'absente'];
  const a = alertesSauvegarde(disparue, 26);
  assert.equal(a.filter((x) => x.alerteEchec).length, 0); // aucun courriel d'échec
  assert.equal(a.filter((x) => x.alerteFraicheur).length, 6); // l'alerte de fraîcheur voit tout
  assert.equal(a[4].ageDerniereReussieH, 32);
  assert.equal(a[0].ageDerniereReussieH, 8);
  // Un échec isolé : vu par les deux alertes
  const isole = alertesSauvegarde(['ok', 'echec', 'ok'], 26);
  assert.deepEqual(isole.map((x) => [x.alerteEchec, x.alerteFraicheur]), [[false, false], [true, true], [false, false]]);
  // Seuil de 48 h : la première nuit manquée passe inaperçue
  assert.equal(alertesSauvegarde(['ok', 'absente', 'absente'], 48)[1].alerteFraicheur, false);
  assert.equal(alertesSauvegarde(['ok', 'absente', 'absente'], 48)[2].alerteFraicheur, true);
});

test('autres valeurs citées dans les pages de la partie III', () => {
  // Chapitre 9, types : différentielles et incrémentales sur une semaine (800 Go, 2 Go/jour)
  assert.equal(bilanType('differentielle', 800, 2, 6).stockeCycle - 800, 42);
  assert.equal(bilanType('incrementale', 800, 2, 6).stockeCycle - 800, 12);
  // Chapitre 9, exercice du cabinet : 840 Go sur 100 Mbit/s (80 % utiles)
  const fibre = debitReseauMoS(0.1);
  assert.equal(fibre, 10);
  proche(dureeTransfertH(840, fibre), 23.33, 0.01);
  proche(dureeTransfertH(2, fibre) * 60, 3.33, 0.01); // 2 Go de changements : 3 à 4 minutes
  // Chapitre 10, page 2 : 2 To sur 10 Gbit/s ; perte au pire avec sauvegardes toutes les 6 h
  proche(dureeTransfertH(2000, debitReseauMoS(10)), 0.556, 1e-3);
  proche(10.5556 - dureeTransfertH(2000, 100) + dureeTransfertH(2000, debitReseauMoS(10)), 5.556, 1e-3);
  assert.equal(perteMaxH(6, 0.5, 0.25), 6.75);
  assert.equal(formatHeures(dureeTransfertH(2000, 100)), '5 h 33 min');
  // Chapitre 10, exercice : 83 minutes de copie, RTO après correction
  proche(dureeTransfertH(500, 100) * 60, 83.33, 0.01);
  assert.equal(formatHeures(3.139), '3 h 08 min');
  // Chapitre 12 : 2 To à 250 Mo/s
  assert.equal(formatHeures(dureeTransfertH(2000, 250)), '2 h 13 min');
});
