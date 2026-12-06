import { test } from 'node:test';
import assert from 'node:assert/strict';
import { satisfies, minimalSubset, countValue } from '../engine/dice.js';
import { A } from './helpers.mjs';

test('Zählsymbole werden über mehrere Würfel addiert', () => {
  assert.equal(satisfies([{ sym: 'sym_a', n: 5 }], [A(2), A(3)]), true);
  assert.equal(satisfies([{ sym: 'sym_a', n: 5 }], [A(2), A(2)]), false);
});

test('Einzelsymbole brauchen je einen eigenen Würfel', () => {
  const conds = [{ sym: 'sym_b' }, { sym: 'sym_b' }];
  assert.equal(satisfies(conds, [{ sym: 'sym_b' }]), false);
  assert.equal(satisfies(conds, [{ sym: 'sym_b' }, { sym: 'sym_b' }]), true);
});

test('Ein Würfel kann nicht gleichzeitig Symbol und Summe erfüllen', () => {
  const conds = [{ sym: 'sym_c' }, { sym: 'sym_a', n: 4 }];
  assert.equal(satisfies(conds, [{ sym: 'sym_e' }]), false);
  assert.equal(satisfies(conds, [{ sym: 'sym_e' }, { sym: 'sym_e' }]), true);
});

test('Joker zählt als 4 oder als beliebiges Bildsymbol', () => {
  assert.equal(countValue({ sym: 'sym_e' }), 4);
  assert.equal(satisfies([{ sym: 'sym_d' }], [{ sym: 'sym_e' }]), true);
  assert.equal(satisfies([{ sym: 'sym_a', n: 4 }], [{ sym: 'sym_e' }]), true);
});

test('Oder-Bedingung und Kosten', () => {
  const conds = [{ any: ['sym_c', 'sym_d'] }, { cost: 'res_sanity', n: 1 }];
  assert.equal(satisfies(conds, [{ sym: 'sym_d' }]), true);
  assert.equal(satisfies(conds, [{ sym: 'sym_b' }]), false);
});

test('minimalSubset wählt die kleinste passende Auswahl', () => {
  const faces = [A(1), A(3), { sym: 'sym_b' }, A(2), { sym: 'sym_c' }];
  const idx = minimalSubset([{ sym: 'sym_a', n: 3 }, { sym: 'sym_b' }], faces);
  assert.deepEqual(idx.sort(), [1, 2]);
  assert.equal(minimalSubset([{ sym: 'sym_d' }], faces), null);
});

test('minimalSubset verwendet bevorzugte (gesicherte) Würfel zuerst', () => {
  const faces = [{ sym: 'sym_b' }, A(2), { sym: 'sym_b' }, A(2)];
  // Ohne Vorgabe: erster passender Würfel; mit Vorgabe: der gesicherte Würfel an Position 2.
  assert.deepEqual(minimalSubset([{ sym: 'sym_b' }], faces), [0]);
  assert.deepEqual(minimalSubset([{ sym: 'sym_b' }], faces, [false, false, true, false]), [2]);
  // Gesicherter Würfel deckt nur einen Teil ab: er wird trotzdem verwendet, ergänzt um frische Würfel.
  assert.deepEqual(minimalSubset([{ sym: 'sym_a', n: 4 }], faces, [false, false, false, true]), [1, 3]);
  // Unnötige gesicherte Würfel werden nicht zusätzlich verbraucht.
  assert.deepEqual(minimalSubset([{ sym: 'sym_b' }], faces, [true, false, true, false]), [0]);
});
