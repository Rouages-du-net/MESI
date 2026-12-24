import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLAVIER, DEFAUTS_PAGE, PALETTE, PROFILS, RESTITUTION, SERVICES_ETAT,
  contraste, etatConformite, formatContraste, lireCouleur, microentreprise, regimes, validiteDeclaration, variante, versHexa,
} from '../src/lib/accessibilite.ts';
import { formatDate, lireDate } from '../src/lib/rgpd.ts';

const c = (h: string) => lireCouleur(h)!;
const r = (a: string, b: string) => contraste(c(a), c(b)).toFixed(2);

test('contrastes du livre : fond blanc et fond sombre', () => {
  assert.deepEqual(['#aaaaaa', '#595959', '#2e7d32', '#c62828', '#f9a825'].map((x) => r(x, '#ffffff')), ['2.32', '7.00', '5.13', '5.62', '1.97']);
  assert.deepEqual(['#2e7d32', '#c62828', '#f9a825', '#66bb6a', '#ef5350'].map((x) => r(x, '#1e1e1e')), ['3.25', '2.97', '8.46', '7.05', '4.78']);
  assert.equal(r('#000000', '#ffffff'), '21.00');
  assert.equal(r('#ffffff', '#000000'), '21.00');
});

test('lecture des couleurs', () => {
  assert.deepEqual(lireCouleur('#abc'), [170, 187, 204]);
  assert.deepEqual(lireCouleur(' 1E1E1E '), [30, 30, 30]);
  assert.equal(lireCouleur('#12'), null);
  assert.equal(lireCouleur('rouge'), null);
  assert.equal(versHexa([1, 2, 255]), '#0102ff');
});

test('un contraste affiché n’est jamais arrondi vers le haut', () => {
  assert.equal(formatContraste(4.499), '4,49:1');
  assert.equal(formatContraste(21), '21,00:1');
});

test('variante : atteint le seuil, et ne change rien quand la couleur convient', () => {
  for (const fond of ['#ffffff', '#1e1e1e'])
    for (const { hexa } of PALETTE) {
      const v = variante(c(hexa), c(fond), 4.5)!;
      assert.ok(contraste(v, c(fond)) >= 4.5, `${hexa} sur ${fond}`);
    }
  assert.equal(versHexa(variante(c('#c62828'), c('#ffffff'), 4.5)!), '#c62828');
  assert.equal(variante(c('#777777'), c('#777777'), 21), null);
});

test('microentreprise : effectif et (chiffre d’affaires ou bilan)', () => {
  assert.ok(microentreprise({ effectif: 9, ca: 3, bilan: 1.5 }));
  assert.ok(microentreprise({ effectif: 9, ca: 2, bilan: 2 }));
  assert.ok(!microentreprise({ effectif: 9, ca: 3, bilan: 2.5 }));
  assert.ok(!microentreprise({ effectif: 10, ca: 1, bilan: 1 }));
});

test('régimes des exemples', () => {
  const vus = PROFILS.map(({ profil }) => {
    const x = regimes(profil);
    return [x.article47.applicable, x.directive.applicable];
  });
  assert.deepEqual(vus, [[true, false], [true, true], [true, true], [false, true], [false, false], [true, false]]);
  // Exactement 250 M€ : le seuil n'est pas dépassé
  assert.ok(!regimes({ ...PROFILS[5].profil, caFrance: 250 }).article47.applicable);
  // Grande entreprise : l'Arcom ne contrôle que le déclaratif
  assert.ok(!regimes(PROFILS[2].profil).article47.controleTechnique);
  assert.ok(regimes(PROFILS[1].profil).article47.controleTechnique);
  assert.equal(regimes(PROFILS[2].profil).directive.controleurs, 'DGCCRF, ACPR, AMF, Banque de France');
});

test('état de conformité : RGAA 4.1.2 et bêta du RGAA 5', () => {
  assert.equal(etatConformite('4', true, 100, false), 'totale');
  assert.equal(etatConformite('4', true, 50, true), 'partielle');
  assert.equal(etatConformite('4', true, 49, false), 'non');
  assert.equal(etatConformite('4', false, 100, false), 'non');
  assert.equal(etatConformite('5', true, 82, true), 'non');
  assert.equal(etatConformite('5', true, 82, false), 'partielle');
});

test('déclaration : trois ans, ou jusqu’à la refonte', () => {
  const p = lireDate('2024-03-15');
  const v = validiteDeclaration(p, lireDate('2026-12-24'), false);
  assert.equal(formatDate(v.limite), 'lundi 15 mars 2027');
  assert.ok(v.valide);
  assert.ok(validiteDeclaration(p, lireDate('2027-03-15'), false).valide);
  assert.ok(!validiteDeclaration(p, lireDate('2027-03-16'), false).valide);
  assert.ok(!validiteDeclaration(p, lireDate('2026-12-24'), true).valide);
});

test('page d’état : la première version n’annonce aucun état, la seconde les annonce tous', () => {
  for (const s of SERVICES_ETAT) {
    assert.ok(!RESTITUTION.avant.some((l) => l.includes(s.texte)));
    assert.ok(RESTITUTION.apres.some((l) => l.includes(s.nom) && l.includes(s.texte)));
  }
  assert.deepEqual([CLAVIER.avant.length, CLAVIER.apres.length], [1, 3]);
});

test('défauts : quatre trouvés par l’outil, quatre invisibles', () => {
  assert.equal(DEFAUTS_PAGE.filter((d) => d.attendu === 'automatique').length, 4);
  assert.equal(DEFAUTS_PAGE.filter((d) => d.attendu === 'manuel').length, 4);
  assert.equal(new Set(DEFAUTS_PAGE.map((d) => d.id)).size, 8);
});
