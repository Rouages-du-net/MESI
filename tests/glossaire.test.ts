import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ancres, enHtml, simplifier } from '../src/lib/glossaire.ts';

const entrees = JSON.parse(readFileSync(new URL('../src/data/glossaire.json', import.meta.url), 'utf8'));

test('glossaire : entrées complètes, ancres uniques et non vides', () => {
  assert.ok(entrees.length > 100);
  for (const e of entrees) {
    assert.ok(e.terme && e.definition && e.chapitres.length > 0, e.terme);
    for (const n of e.chapitres) assert.ok(n >= 1 && n <= 32, `${e.terme} : chapitre ${n}`);
  }
  const ids = ancres(entrees);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(Boolean));
});

test('glossaire : deux entrées de même nom ont deux ancres', () => {
  assert.deepEqual(ancres([{ terme: 'DORA' }, { terme: 'DORA' }]), ['dora', 'dora-2']);
});

test('glossaire : la recherche ignore accents et majuscules, le HTML est échappé', () => {
  assert.equal(simplifier('Défaillance d’un BIEN'), "defaillance d'un bien");
  assert.equal(enHtml('*log* <b> `a`'), '<em>log</em> &lt;b&gt; <code>a</code>');
});
