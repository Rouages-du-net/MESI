// Vérifie les calculs du chapitre 32 et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/synthese.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGES_CHAPITRES,
  QUESTIONS,
  SAVOIRS,
  bareme,
  chapitresARevoir,
  coutHoraire,
  debitMoyenGbits,
  debitPointeGbits,
  delaiRetourMois,
  gainAnnuel,
  goParHeure,
  heuresIndisponibilite,
  justifier,
  lienChapitre,
  niveauRisque,
  nombreIncidents,
  postesCoutSavoirs,
  retourSurInvestissementPct,
  scoreParPartie,
  volumeMensuelTo,
} from '../src/lib/synthese.ts';
import {
  budgetMinutes,
  disponibiliteDepuisMtbfMttr,
  formatDuree,
  heuresAvantEpuisement,
  indisponibiliteAutoriseeMinutes,
  seuilAlerte,
  tauxDeConsommation,
} from '../src/lib/dispo.ts';
import { perteMaxH } from '../src/lib/sauvegarde.ts';
import { centile, moyenne } from '../src/lib/supervision.ts';
import { prioriteMatrice } from '../src/lib/priorisation.ts';
import { existsSync } from 'node:fs';

const proche = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} attendu proche de ${b} (± ${tol})`);

// ---------------------------------------------------------------------------
// Questionnaire
// ---------------------------------------------------------------------------

test('trente questions, numérotées de 1 à 30, réparties dans les huit parties', () => {
  assert.equal(QUESTIONS.length, 30);
  assert.deepEqual(QUESTIONS.map((q) => q.numero), Array.from({ length: 30 }, (_, i) => i + 1));
  const parPartie = scoreParPartie([]).map((p) => p.total);
  assert.deepEqual(parPartie, [4, 3, 4, 4, 4, 4, 4, 3]);
});

test('les liens de chapitre pointent vers des pages existantes (parties I à VII)', () => {
  for (const [n, { lien }] of Object.entries(PAGES_CHAPITRES)) {
    if (Number(n) >= 29) continue; // chapitres 29 à 31 : rédigés en parallèle
    const fichier = new URL(`../src/content/docs${lien.replace(/\/$/, '')}.mdx`, import.meta.url);
    assert.ok(existsSync(fichier), `page manquante pour le chapitre ${n} : ${lien}`);
  }
  for (let n = 1; n <= 31; n++) assert.ok(lienChapitre(n), `chapitre ${n} sans lien`);
  assert.equal(lienChapitre(33), null);
});

test('barème : 26 et plus, 20 à 25, moins de 20', () => {
  assert.equal(bareme(30).niveau, 'acquis');
  assert.equal(bareme(26).niveau, 'acquis');
  assert.equal(bareme(25).niveau, 'relire');
  assert.equal(bareme(20).niveau, 'relire');
  assert.equal(bareme(19).niveau, 'reprendre');
});

test('chapitres à revoir : sans doublon, triés', () => {
  assert.deepEqual(chapitresARevoir([3, 21, 12]), [4, 13, 16, 24]);
  assert.deepEqual(chapitresARevoir([]), []);
  const s = scoreParPartie([1, 2, 30]);
  assert.deepEqual(s[0], { partie: 'I', bonnes: 2, total: 4 });
  assert.deepEqual(s[7], { partie: 'VIII', bonnes: 2, total: 3 });
});

test('Q3 : 99,9 % sur 30 jours = 43,2 min ; les distracteurs', () => {
  proche(indisponibiliteAutoriseeMinutes(0.999, 30 * 24), 43.2, 1e-9);
  assert.equal(formatDuree(43.2), '43 min 12 s');
  assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(0.9999, 30 * 24)), '4 min 19 s');
  assert.equal(formatDuree(indisponibiliteAutoriseeMinutes(0.99, 30 * 24)), '7 h 12 min');
  // 99,9 % sur un an : 525,6 min = 8 h 45 min 36 s, arrondi à 8 h 46 min
  proche(indisponibiliteAutoriseeMinutes(0.999, 8760), 525.6, 1e-9);
  assert.equal(formatDuree(525.6), '8 h 46 min');
});

test('Q9 : export de 2 h, copie hors site 1 h après la fin : 27 h au pire', () => {
  assert.equal(perteMaxH(24, 2, 1), 27);
});

test('Q12 : moyenne 264 ms, médiane 120 ms, p95 120 ms, p99 3 000 ms', () => {
  const v = [...Array(95).fill(120), ...Array(5).fill(3000)];
  assert.equal(moyenne(v), 264);
  assert.equal(centile(v, 50), 120);
  assert.equal(centile(v, 95), 120);
  assert.equal(centile(v, 96), 3000);
  assert.equal(centile(v, 99), 3000);
});

test('Q16 : impact élevé, urgence moyenne → P2', () => {
  assert.equal(prioriteMatrice('eleve', 'moyen'), 'P2');
});

test("Q21 : taux de consommation 14,4 avec un objectif de 99,9 %", () => {
  proche(tauxDeConsommation(0.0144, 0.999), 14.4, 1e-9); // 1,44 % d'erreurs
  proche(seuilAlerte(0.02, 30, 1), 14.4, 1e-9); // 2 % du budget de 30 jours en 1 h
  proche((14.4 * 1) / 720, 0.02, 1e-12);
  proche(heuresAvantEpuisement(30, 14.4), 50, 1e-9); // 50 h ≈ 2,1 jours, pas 14,4 jours
});

// ---------------------------------------------------------------------------
// Exercice intégral : Savoirs en ligne
// ---------------------------------------------------------------------------

test('énoncé : 50 000 abonnés à 50 € = 2,5 M€', () => {
  assert.equal(SAVOIRS.abonnes * SAVOIRS.prixAnnuel, SAVOIRS.chiffreAffaires);
});

test('A1 : 96,2 % sur un an = 333 h, soit 74 incidents de 4 h 30', () => {
  const h = heuresIndisponibilite(SAVOIRS.dispoMesuree);
  proche(h, 332.88, 1e-9);
  assert.equal(Math.round(h), 333);
  proche(h / 12, 27.74, 1e-9); // près de 28 h par mois
  const n = nombreIncidents(h, SAVOIRS.mttrH);
  assert.equal(Math.round(n), 74);
  assert.ok(n / 52 > 1); // plus d'un par semaine
  proche(heuresIndisponibilite(0.995), 43.8, 1e-9);
  proche(heuresIndisponibilite(0.999), 8.76, 1e-9);
});

test("A1 : MTBF d'environ 114 h et MTTR de 4,5 h redonnent 96,2 %", () => {
  const h = heuresIndisponibilite(SAVOIRS.dispoMesuree);
  const n = nombreIncidents(h, SAVOIRS.mttrH);
  const mtbf = (8760 - h) / n;
  assert.equal(Math.round(mtbf), 114);
  proche(disponibiliteDepuisMtbfMttr(114, 4.5), 0.962, 0.0005);
  // Même nombre de pannes, MTTR ramené à 45 min : 99,3 %
  proche(disponibiliteDepuisMtbfMttr(114, 0.75), 0.9935, 0.0005);
});

test('A2 : niveaux de la grille gravité × probabilité', () => {
  assert.equal(niveauRisque('elevee', 'moyenne'), 'eleve'); // 1 : perte de la base
  assert.equal(niveauRisque('elevee', 'elevee'), 'eleve'); // 2 : serveur unique
  assert.equal(niveauRisque('moyenne', 'elevee'), 'eleve'); // 3 et 4
  assert.equal(niveauRisque('moyenne', 'moyenne'), 'moyen'); // 5 : conformité
  assert.equal(niveauRisque('elevee', 'faible'), 'moyen');
  assert.equal(niveauRisque('faible', 'moyenne'), 'faible');
});

test("A3 : coût d'une heure d'indisponibilité ≈ 1 085 €", () => {
  const postes = postesCoutSavoirs();
  proche(postes[0].euros, 285.39, 0.01);
  assert.equal(Math.round(postes[0].euros), 285);
  const total = coutHoraire(postes);
  assert.equal(Math.round(total), 1085);
  // Total du livre, calculé avec 285 € arrondis
  assert.equal(285 + 50 + 150 + 500 + 100, 1085);
});

test('B7 : 1,5 Mbit/s ≈ 0,7 Go/h ; 140 To par mois ; débit moyen et de pointe', () => {
  proche(goParHeure(1.5), 0.675, 1e-12);
  assert.equal(Math.round(goParHeure(1.5) * 10) / 10, 0.7);
  const v = volumeMensuelTo(SAVOIRS.abonnes, SAVOIRS.heuresVideoParMois, SAVOIRS.goParHeureArrondi);
  proche(v, 140, 1e-9);
  proche(volumeMensuelTo(150_000, 4, 0.7), 420, 1e-9); // abonnés × 3
  proche(volumeMensuelTo(SAVOIRS.abonnes, 4, goParHeure(1.5)), 135, 1e-9);
  // Débit moyen : 140 To en 30 jours ≈ 0,43 Gbit/s
  proche(debitMoyenGbits(140), 0.432, 0.001);
  // Hypothèse de pointe du cours : 5 % des abonnés en même temps
  proche(debitPointeGbits(2_500, 1.5), 3.75, 1e-12);
  proche(debitPointeGbits(7_500, 1.5), 11.25, 1e-12);
  // Un lien de 1 Gbit/s sert au plus environ 666 flux de 1,5 Mbit/s
  assert.equal(Math.floor(1000 / 1.5), 666);
});

test('C8 : 99,5 % sur 28 jours = 3 h 21 min 36 s de budget', () => {
  proche(budgetMinutes(0.995, 28), 201.6, 1e-9);
  assert.equal(formatDuree(201.6), '3 h 22 min');
});

test('E15 : gain, retour sur investissement et délai de retour', () => {
  // Calcul du livre, avec les valeurs arrondies : 289 h × 1 085 €
  assert.equal(333 - 43.8, 289.2);
  assert.equal(289 * 1085, 313_565);
  proche(retourSurInvestissementPct(313_600, 60_000), 422.67, 0.01);
  proche(delaiRetourMois(60_000, 313_600), 2.296, 0.001);
  // Calcul sans arrondi intermédiaire
  const b = justifier({
    dispoMesuree: SAVOIRS.dispoMesuree,
    mttrH: SAVOIRS.mttrH,
    objectif: SAVOIRS.objectif,
    coutParHeure: coutHoraire(postesCoutSavoirs()),
    coutPlan: SAVOIRS.coutPlan,
    prudence: 1,
  });
  proche(b.heuresEvitees, 289.08, 1e-9);
  assert.ok(b.gain > 313_000 && b.gain < 314_000, `gain ${b.gain}`);
  assert.equal(Math.round(b.roiPct), 423);
  proche(b.delaiMois, 2.3, 0.05);
  // Coût horaire divisé par trois : plus de 100 000 € par an, plan rentable la première année
  const prudent = justifier({ ...{ dispoMesuree: 0.962, mttrH: 4.5, objectif: 0.995, coutPlan: 60_000 }, coutParHeure: 1085, prudence: 3 });
  assert.ok(prudent.gain > 100_000, `gain prudent ${prudent.gain}`);
  assert.ok(prudent.roiPct > 0);
  proche(prudent.delaiMois, 6.9, 0.05);
  assert.equal(gainAnnuel(40, 43.8, 1000), 0);
  assert.equal(delaiRetourMois(60_000, 0), Infinity);
});

test('E15 : valeurs arrondies du cours (≈ 314 000 €)', () => {
  proche(289.08 * 1085, 313_652, 1);
  assert.equal(Math.round(retourSurInvestissementPct(314_000, 60_000)), 423);
  proche(delaiRetourMois(60_000, 314_000), 2.29, 0.01);
});
