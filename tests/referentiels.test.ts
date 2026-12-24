import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITES_HDS, EXEMPLES_NIS2, EXIGENCES_A_CLASSER, MESURES_ISO, PREUVES_ISO, SECTEURS_NIS2, SITUATIONS, SITUATIONS_HDS, THEMES_ANNEXE_A,
  categorieNis2, cycleCertificat, exceptionsType2, plafondNis2, referentielsApplicables, taille,
} from '../src/lib/referentiels.ts';
import { formatDate, lireDate } from '../src/lib/rgpd.ts';

test('annexe A : 93 mesures en quatre thèmes', () => {
  assert.equal(THEMES_ANNEXE_A.reduce((s, t) => s + t.mesures, 0), 93);
  for (const m of MESURES_ISO) {
    const [theme, n] = m.cle.split('.').map(Number);
    assert.ok(n <= THEMES_ANNEXE_A.find((t) => t.numero === theme)!.mesures);
  }
});

test('exercices : identifiants uniques, réponses proposées, chaque mesure employée une fois', () => {
  for (const liste of [EXIGENCES_A_CLASSER, PREUVES_ISO, SITUATIONS_HDS]) assert.equal(new Set(liste.map((e) => e.id)).size, liste.length);
  assert.deepEqual(PREUVES_ISO.map((p) => p.attendu).sort(), MESURES_ISO.map((m) => m.cle).sort());
  assert.ok(SITUATIONS_HDS.every((s) => ACTIVITES_HDS.some((a) => a.cle === s.attendu)));
});

test('cycle de certification de trois ans', () => {
  const c = cycleCertificat(lireDate('2027-03-01'));
  assert.equal(formatDate(c.surveillance1), 'mercredi 1er mars 2028');
  assert.equal(formatDate(c.surveillance2), 'jeudi 1er mars 2029');
  assert.equal(formatDate(c.expiration), 'vendredi 1er mars 2030');
});

test('SOC 2 de type II : une revue oubliée est une exception', () => {
  assert.deepEqual(exceptionsType2([true, false, true, true]), [2]);
  assert.deepEqual(exceptionsType2([true, true, true, true]), []);
});

test('NIS 2 : 18 secteurs, onze à l’annexe I et sept à l’annexe II', () => {
  assert.equal(SECTEURS_NIS2.filter((s) => s.annexe === 'annexe1').length, 11);
  assert.equal(SECTEURS_NIS2.filter((s) => s.annexe === 'annexe2').length, 7);
});

test('NIS 2 : taille (effectif, ou les deux seuils financiers)', () => {
  assert.equal(taille(250, 1, 1), 'grande');
  assert.equal(taille(100, 60, 44), 'grande');
  assert.equal(taille(100, 60, 43), 'moyenne');
  assert.equal(taille(50, 1, 1), 'moyenne');
  assert.equal(taille(49, 11, 11), 'moyenne');
  assert.equal(taille(49, 11, 10), 'petite');
  assert.equal(taille(249, 50, 43), 'moyenne');
});

test('NIS 2 : catégories et plafonds des exemples', () => {
  const cat = EXEMPLES_NIS2.map((e) => {
    const annexe = SECTEURS_NIS2.find((s) => s.cle === e.secteur)!.annexe;
    const c = categorieNis2(annexe, taille(e.effectif, e.ca, e.bilan));
    return [c, plafondNis2(c, e.ca)];
  });
  assert.deepEqual(cat, [['importante', 7], ['essentielle', 18], ['importante', 7], ['hors-champ', 0]]);
  assert.equal(plafondNis2('importante', 1000), 14);
  assert.equal(categorieNis2('annexe2', 'grande'), 'importante');
  assert.equal(categorieNis2('autre', 'grande'), 'hors-champ');
});

test('référentiels : la loi d’abord, HDS entraîne ISO/IEC 27001 une seule fois', () => {
  const r = referentielsApplicables(['preuve', 'us', 'sante', 'personnelles']);
  assert.deepEqual(r.map((x) => x.nom), ['RGPD', 'HDS', 'ISO/IEC 27001', 'SOC 2']);
  assert.equal(referentielsApplicables(['preuve'])[0].nature, 'choix');
  assert.deepEqual(referentielsApplicables([]), []);
  assert.equal(new Set(SITUATIONS.map((s) => s.cle)).size, SITUATIONS.length);
});
