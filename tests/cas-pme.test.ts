// Vérifie les calculs du chapitre 29 (cas de la PME de commerce en ligne) et chaque valeur
// chiffrée citée dans ses pages.
// Lancer : node --test tests/cas-pme.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHANTIERS,
  CHARGE_LIVRE,
  CONTEXTE,
  HORIZONS,
  MESURES_LIVRE,
  RPO_EXPORT_SEUL_H,
  RPO_JOURNAUX_H,
  ajouterJours,
  bilanCapacite,
  blackFriday,
  calculerBilan,
  chiffreAffairesAnnuel,
  chiffreAffairesHoraire,
  codesDansLOrdre,
  comparerAuPlan,
  debitPointeNormal,
  debitPointePic,
  estMicroentreprise,
  jourDeLaSemaine,
  joursEchecAvantAlerte,
  joursEntre,
  niveauRisque,
  rafale,
  requetesParJour,
  simulerLimitReq,
  type Horizon,
} from '../src/lib/cas-pme.ts';
import { debitReseauMoS, etapesReprise, formatHeures, totalH } from '../src/lib/sauvegarde.ts';
import { formatDuree, indisponibiliteAutoriseeMinutes, seuilAlerte, tauxDeConsommation } from '../src/lib/dispo.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);

test('contexte : chiffre d’affaires, conversion, coût horaire', () => {
  const ca = chiffreAffairesAnnuel(CONTEXTE.commandesParJour, CONTEXTE.panierMoyen);
  assert.equal(ca, 3_011_250); // « ≈ 3,0 M€ »
  proche(CONTEXTE.commandesParJour / CONTEXTE.visitesParJour, 0.02); // 2 %
  proche(chiffreAffairesHoraire(CONTEXTE.chiffreAffaires), 342.47, 0.01); // « environ 340 € »
});

test('grille de risque : cohérente avec le tableau du diagnostic', () => {
  for (const c of CHANTIERS) assert.equal(niveauRisque(c.gravite, c.probabilite), c.risqueLivre, `constat ${c.n}`);
  assert.equal(CHANTIERS.length, 12);
  assert.equal(CHANTIERS.filter((c) => c.risqueLivre === 'eleve').length, 11); // « presque tout est élevé »
  assert.equal(niveauRisque('faible', 'eleve'), 'moyen');
  assert.equal(niveauRisque('faible', 'moyen'), 'faible');
});

test('chaque chantier commence dans l’horizon que lui donne le plan', () => {
  for (const c of CHANTIERS) {
    const h = HORIZONS.find((x) => x.cle === c.horizonPlan)!;
    assert.ok(c.debutPlan >= h.debut && c.debutPlan <= h.fin, `constat ${c.n} : ${c.debutPlan} hors de ${h.cle}`);
  }
  // Les horizons se suivent sans se chevaucher.
  for (let i = 1; i < HORIZONS.length; i++) assert.equal(ajouterJours(HORIZONS[i - 1].fin, 1), HORIZONS[i].debut);
  const parHorizon = (h: Horizon) => CHANTIERS.filter((c) => c.horizonPlan === h).map((c) => c.n);
  assert.deepEqual(parHorizon('h1'), [4, 5, 6]);
  assert.deepEqual(parHorizon('h2'), [1, 2, 3, 9, 12]);
  assert.deepEqual(parHorizon('h3'), [8, 10, 11]);
  assert.deepEqual(parHorizon('h4'), [7]);
});

test('comparaison des priorités du lecteur avec le plan', () => {
  const tout = Object.fromEntries(CHANTIERS.map((c) => [c.n, c.horizonPlan]));
  const r = comparerAuPlan(tout);
  assert.equal(r.identiques, 12);
  const autre = comparerAuPlan({ ...tout, 1: 'h1', 7: 'h1', 4: '' });
  assert.equal(autre.identiques, 9);
  assert.equal(autre.voisins, 1); // 1 : h1 au lieu de h2
  assert.equal(autre.eloignes, 1); // 7 : h1 au lieu de h4
  assert.equal(autre.lignes.find((l) => l.n === 4)!.statut, 'vide');
  assert.equal(autre.lignes.find((l) => l.n === 7)!.ecart, -3);
});

test('dates du plan : jours de la semaine et durées du diagramme de Gantt', () => {
  assert.equal(blackFriday(2025), '2025-11-28');
  assert.equal(jourDeLaSemaine('2025-11-28'), 'vendredi'); // Black Friday raté « un vendredi soir »
  assert.equal(blackFriday(2026), '2026-11-27');
  assert.equal(jourDeLaSemaine('2026-11-27'), 'vendredi');
  assert.equal(jourDeLaSemaine('2026-02-16'), 'lundi');
  // Gel : du lundi 16 au lundi 30 novembre (14 jours)
  assert.equal(jourDeLaSemaine('2026-11-16'), 'lundi');
  assert.equal(ajouterJours('2026-11-16', 14), '2026-11-30');
  assert.equal(jourDeLaSemaine('2026-11-30'), 'lundi');
  // Fins des tâches du Gantt
  assert.equal(ajouterJours('2026-02-16', 14), '2026-03-02'); // phase 1 : deux semaines
  assert.equal(ajouterJours('2026-03-02', 30), '2026-04-01'); // sauvegarde
  assert.equal(ajouterJours('2026-04-06', 30), '2026-05-06'); // réplique : phase 2 de mars à mai
  assert.equal(ajouterJours('2026-04-01', 45), '2026-05-16'); // supervision
  assert.equal(ajouterJours('2026-05-04', 30), '2026-06-03'); // incidents : phase 3 d'avril à juin
  assert.equal(ajouterJours('2026-05-18', 45), '2026-07-02'); // RGPD
  assert.equal(ajouterJours('2026-06-01', 120), '2026-09-29'); // accessibilité : phase 4 de mai à septembre
  assert.equal(ajouterJours('2026-09-14', 60), '2026-11-13'); // tests de charge, avant le gel
  assert.equal(joursEntre('2026-02-16', '2026-11-27'), 284); // environ neuf mois et demi
});

test('certificat : neuf jours d’échec de renouvellement avant l’alerte', () => {
  assert.equal(joursEchecAvantAlerte(30, 21), 9);
});

test('RPO et RTO de la phase 2 (fonctions du chapitre 10)', () => {
  proche(RPO_EXPORT_SEUL_H, 24.5); // 24 h 30
  proche(RPO_JOURNAUX_H * 60, 6); // environ 6 min
  assert.equal(formatHeures(RPO_EXPORT_SEUL_H), '24 h 30 min');
  const debit = debitReseauMoS(1);
  assert.equal(debit, 100);
  const etapes = etapesReprise({
    detectionH: 0.25,
    decisionH: 0.25,
    preparationH: 0.5,
    volumeGo: 60,
    debitMoS: debit,
    rechargementH: 0.75,
    verificationH: 0.5,
  });
  proche(etapes[3].heures, 1 / 6); // copie de 60 Go : 10 min
  proche(totalH(etapes), 2.4167, 1e-4);
  assert.equal(formatHeures(totalH(etapes)), '2 h 25 min');
  assert.ok(totalH(etapes) < 4);
  // Avant : export sur le serveur lui-même, sans copie automatique ; s'il survit, 24 h 15 au pire
  assert.equal(formatHeures(24 + 0.25), '24 h 15 min');
});

test('budget mensuel de 99,5 % et panne nocturne', () => {
  const b = indisponibiliteAutoriseeMinutes(0.995, 30 * 24);
  proche(b, 216);
  assert.equal(formatDuree(b), '3 h 36 min');
  proche((9 * 60) / b, 2.5); // une panne de 23 h à 8 h : deux mois et demi de budget
});

test('seuils des alertes de budget pour 99,5 % (question 6)', () => {
  proche(seuilAlerte(0.02, 30, 1) * (1 - 0.995), 0.072); // 14,4 × 0,5 % = 7,2 %
  proche(seuilAlerte(0.05, 30, 6) * (1 - 0.995), 0.03); // 6 × 0,5 % = 3 %
  proche(14.4 * 0.001, 0.0144); // boutique.yml : SLO 99,9 %, seuil 1,44 %
  assert.ok(tauxDeConsommation(0.08, 0.995) > 14.4); // 8 % d'erreurs : alerte rapide
  assert.ok(!(tauxDeConsommation(0.03, 0.995) > 14.4)); // 3 % : pas d'alerte rapide
  assert.ok(!(tauxDeConsommation(0.03, 0.995) > 6 + 1e-9)); // ni lente : 3 % est pile au seuil (strict)
});

test('dimensionnement du pic', () => {
  proche(37 / 40, 0.925);
  assert.equal(requetesParJour(CHARGE_LIVRE), 137_500);
  proche(debitPointeNormal(CHARGE_LIVRE), 4.583, 1e-3); // « ≈ 4,6 req/s »
  proche(debitPointePic(CHARGE_LIVRE), 36.67, 0.01); // « environ 37 req/s »
  const deux = bilanCapacite(debitPointePic(CHARGE_LIVRE), 40, 2);
  proche(deux.lignes[0].utilisation, 0.458, 1e-3);
  proche(deux.lignes[1].utilisation, 0.917, 1e-3); // un serveur perdu : 92 %
  assert.equal(deux.lignes[1].verdict, 'tendu');
  assert.equal(deux.necessairesNPlus1, 3); // à 80 % d'utilisation au plus
  // Le pic réel (41 req/s) aurait saturé le serveur restant
  assert.equal(bilanCapacite(41, 40, 2).lignes[1].verdict, 'sature');
  const trois = bilanCapacite(debitPointePic(CHARGE_LIVRE), 40, 3);
  proche(trois.lignes[1].utilisation, 0.458, 1e-3); // 46 %
  proche(bilanCapacite(41, 40, 3).lignes[1].utilisation, 0.5125); // 51 %
  proche(bilanCapacite(41, 40, 3).lignes[0].utilisation, 0.342, 1e-3); // 34 % sans panne
  // Une erreur d'estimation de 10 % dépasse déjà la capacité d'un serveur
  assert.ok(debitPointePic(CHARGE_LIVRE) * 1.1 > 40);
  proche((41 / debitPointePic(CHARGE_LIVRE) - 1) * 100, 11.8, 0.05); // pic réel : 12 % au-dessus
});

test('limit_req : 10 validations simultanées, rate=2r/s burst=5 (essai du livre)', () => {
  const r = simulerLimitReq(rafale(10), 2, 5);
  assert.deepEqual(
    r.map((x) => x.issue),
    ['immediate', 'differee', 'differee', 'differee', 'differee', 'differee', 'rejetee', 'rejetee', 'rejetee', 'rejetee'],
  );
  assert.deepEqual(r.map((x) => x.attente).slice(0, 6), [0, 500, 1000, 1500, 2000, 2500]);
  assert.deepEqual(codesDansLOrdre(r), [200, 429, 429, 429, 429, 200, 200, 200, 200, 200]);
});

test('limit_req : nodelay et client normal', () => {
  const n = simulerLimitReq(rafale(10), 2, 5, true);
  assert.equal(n.filter((x) => x.issue === 'immediate').length, 6);
  assert.equal(n.filter((x) => x.issue === 'rejetee').length, 4);
  // Un client normal : une validation, puis une autre 3 s plus tard
  const c = simulerLimitReq([0, 3000], 2, 5);
  assert.deepEqual(c.map((x) => x.issue), ['immediate', 'immediate']);
  // Un robot à 10 req/s pendant 3 s : le débit admis tend vers 2 req/s
  const robot = simulerLimitReq(rafale(30, 10), 2, 5);
  const admises = robot.filter((x) => x.issue !== 'rejetee').length;
  assert.equal(admises, 11);
  // Zone par_ip du catalogue : 20 r/s, burst 40, nodelay ; 60 requêtes simultanées
  const cat = simulerLimitReq(rafale(60), 20, 40, true);
  assert.equal(cat.filter((x) => x.issue === 'immediate').length, 41);
});

test('résultats mesurés : MTTR, SLI, budget d’erreur', () => {
  const b = calculerBilan(MESURES_LIVRE);
  proche(b.mttrAvantMin, 116);
  proche(b.mttrApresMin, 31.5);
  proche(b.sli * 100, 99.871, 1e-3); // 99,87 %
  proche(b.budgetEchecs, 225);
  proche(b.partConsommee * 100, 25.78, 0.01); // 25,8 %
  proche(b.budgetRestantPct, 74.22, 0.01);
  assert.equal(b.politique.niveau, 'vert');
  proche(b.panneMensuelleMin, 216);
  // Passage au jaune : à partir de 113 échecs (plus de la moitié des 225)
  assert.equal(calculerBilan({ ...MESURES_LIVRE, echecs: 112 }).politique.niveau, 'vert');
  assert.equal(calculerBilan({ ...MESURES_LIVRE, echecs: 113 }).politique.niveau, 'jaune');
  // Black Friday : 41 req/s sur un seul serveur de 40 req/s
  proche(bilanCapacite(41, 40, 2).lignes[1].utilisation, 1.025);
  // 45 000 requêtes en 28 jours : environ 1 600 par jour
  proche(MESURES_LIVRE.requetes / 28, 1607, 1);
});

test('microentreprise au sens de la directive (UE) 2019/882', () => {
  assert.equal(estMicroentreprise(12, 3_000_000, 1_500_000), false); // Maison Lainière
  assert.equal(estMicroentreprise(8, 1_500_000, 1_000_000), true); // le concurrent
  assert.equal(estMicroentreprise(9, 3_000_000, 1_500_000), true); // 9 salariés, bilan ≤ 2 M€
  assert.equal(estMicroentreprise(9, 3_000_000, 2_500_000), false); // 9 salariés, bilan > 2 M€
  assert.equal(estMicroentreprise(10, 1_000_000, 1_000_000), false); // 10 personnes : plus « moins de 10 »
});
