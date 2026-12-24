// Vérifie les règles du chapitre 25 (RGPD et exploitation) et chaque valeur citée dans ses pages.
// Lancer : node --test tests/rgpd.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import {
  CRITERES_AIPD, DONNEES_A_CLASSER, PROJETS_AIPD, STATUTS_DONNEE, SUITES_VIOLATION, VIOLATIONS,
  attaquer, avisAipd, conservationFiscale, delegueObligatoire, dictionnaire, dureeForceBrute,
  echeanceDemande, empreinteACle, empreinteSansCle, estOuvrable, formatDate, joursFeries, lireDate,
  paques, plafondAmende, registreObligatoire, type Organisme,
} from '../src/lib/rgpd.ts';
import { ajouterHeures, formatDateHeure, lireDateHeure } from '../src/lib/cycle-incident.ts';

const d = lireDate;

test('exercices de classement : réponses connues, identifiants uniques', () => {
  for (const [elements, choix] of [[DONNEES_A_CLASSER, STATUTS_DONNEE], [VIOLATIONS, SUITES_VIOLATION]] as const) {
    const cles = choix.map((c) => c.cle as string);
    assert.equal(new Set(elements.map((e) => e.id)).size, elements.length);
    for (const e of elements) for (const r of [e.attendu, ...(e.acceptes ?? [])]) assert.ok(cles.includes(r));
  }
});

const pme: Organisme = {
  effectif: 40, public: false, suiviGrandeEchelle: false, sensiblesGrandeEchelle: false,
  nonOccasionnel: true, risque: false, sensibles: false,
};

test('registre : la dispense sous 250 employés tombe dès une exception', () => {
  assert.equal(registreObligatoire(pme).obligatoire, true);
  assert.equal(registreObligatoire({ ...pme, nonOccasionnel: false }).obligatoire, false);
  assert.equal(registreObligatoire({ ...pme, nonOccasionnel: false, sensibles: true }).obligatoire, true);
  assert.equal(registreObligatoire({ ...pme, nonOccasionnel: false, effectif: 249 }).obligatoire, false);
  assert.equal(registreObligatoire({ ...pme, nonOccasionnel: false, effectif: 250 }).obligatoire, true);
});

test('délégué : trois cas, aucun seuil d’effectif', () => {
  assert.equal(delegueObligatoire(pme).obligatoire, false);
  assert.equal(delegueObligatoire({ ...pme, effectif: 2000 }).obligatoire, false);
  assert.equal(delegueObligatoire({ ...pme, effectif: 15, sensiblesGrandeEchelle: true }).obligatoire, true);
  assert.equal(delegueObligatoire({ ...pme, public: true }).obligatoire, true);
});

test('AIPD : neuf critères, seuil de deux, liste de la CNIL', () => {
  assert.equal(CRITERES_AIPD.length, 9);
  assert.equal(avisAipd(1, false), 'a-documenter');
  assert.equal(avisAipd(2, false), 'recommandee');
  assert.equal(avisAipd(0, true), 'requise');
  const avis = PROJETS_AIPD.map((p) => avisAipd(p.criteres.length, p.listeCnil));
  assert.deepEqual(avis, ['requise', 'recommandee', 'a-documenter']);
});

test('empreintes : mêmes résultats que node:crypto, normalisation', async () => {
  const v = 'jean.martin@exemple.fr';
  const cle = 'une-cle-de-demonstration-de-32-car';
  assert.equal(await empreinteSansCle(v), createHash('sha256').update(v).digest('hex').slice(0, 16));
  assert.equal(await empreinteACle(v, cle), createHmac('sha256', cle).update(v).digest('hex').slice(0, 16));
  assert.equal(await empreinteACle(' Jean.Martin@Exemple.fr ', cle), await empreinteACle(v, cle));
});

test('attaque par dictionnaire : réussit sans clé, échoue avec, réussit si la clé fuit', async () => {
  const v = 'jean.martin@exemple.fr';
  const cle = 'une-cle-de-demonstration-de-32-car';
  const dico = dictionnaire('exemple.fr');
  assert.equal(dico.length, 1200);
  assert.deepEqual(await attaquer(await empreinteSansCle(v), dico, empreinteSansCle), { trouve: v, essais: 61 });
  const cible = await empreinteACle(v, cle);
  assert.deepEqual(await attaquer(cible, dico, empreinteSansCle), { trouve: null, essais: 1200 });
  assert.equal((await attaquer(cible, dico, (x) => empreinteACle(x, cle))).trouve, v);
});

test('page 4 : toutes les adresses IPv4 en 4,3 s à un milliard d’essais par seconde', () => {
  assert.ok(Math.abs(dureeForceBrute(2 ** 32, 1e9) - 4.3) < 0.01);
});

test('Pâques et jours fériés', () => {
  assert.equal(paques(2026), d('2026-04-05'));
  assert.equal(paques(2027), d('2027-03-28'));
  assert.equal(paques(2028), d('2028-04-16'));
  assert.equal(joursFeries(2027).length, 11);
  assert.equal(estOuvrable(d('2027-05-06')), false); // Ascension
  assert.equal(estOuvrable(d('2027-05-17')), false); // lundi de Pentecôte
  assert.equal(estOuvrable(d('2027-05-18')), true);
});

test('page 6 : échéances d’une demande', () => {
  const a = echeanceDemande(d('2027-01-31'));
  assert.equal(formatDate(a.brute), 'dimanche 28 février 2027');
  assert.equal(formatDate(a.echeance), 'lundi 1er mars 2027');
  assert.equal(a.reportee, true);
  assert.equal(formatDate(a.prolongee), 'vendredi 30 avril 2027');
  assert.equal(formatDate(a.alerte), 'vendredi 19 février 2027');
  const b = echeanceDemande(d('2027-04-01'));
  assert.equal(formatDate(b.echeance), 'lundi 3 mai 2027'); // 1er mai : férié et samedi
  const c = echeanceDemande(d('2027-02-09'));
  assert.equal(formatDate(c.echeance), 'mardi 9 mars 2027');
  assert.equal(c.reportee, false);
  assert.ok(Number.isNaN(d('2027-02-31')));
});

test('page 5 : documents fiscaux, six ou dix ans', () => {
  const f = (s: string) => conservationFiscale(d(s));
  assert.deepEqual([f('2020-12-15').annees, f('2020-12-15').fin], [6, d('2026-12-15')]);
  assert.deepEqual([f('2021-03-10').annees, f('2021-03-10').fin], [10, d('2031-03-10')]);
  assert.equal(f('2021-03-10').finSixAns, d('2027-03-10'));
  assert.deepEqual([f('2021-01-01').annees, f('2021-01-01').limite], [6, true]);
  assert.equal(f('2021-01-02').annees, 10);
});

test('page 7 : 72 heures et plafonds d’amende', () => {
  assert.equal(formatDateHeure(ajouterHeures(lireDateHeure('2026-12-04 08:40'), 72)), 'lundi 7 décembre 2026 à 08:40');
  assert.equal(plafondAmende(800e6, 'obligations'), 16e6);
  assert.equal(plafondAmende(800e6, 'principes'), 32e6);
  assert.equal(plafondAmende(5e6, 'obligations'), 10e6);
});

test('page 5 : 26 rotations hebdomadaires, 182 jours', () => assert.equal(26 * 7, 182));

test('page 8 : découverte du vendredi 18 h, échéance du lundi 18 h', () => {
  assert.equal(formatDateHeure(ajouterHeures(lireDateHeure('2026-12-11 18:00'), 72)), 'lundi 14 décembre 2026 à 18:00');
});
