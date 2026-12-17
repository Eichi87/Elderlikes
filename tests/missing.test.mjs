import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingConds, SYM } from '../engine/dice.js';
import { PATTERNS } from '../ui/haptics.js';

const f = (sym, value) => (value ? { sym, value } : { sym });

test('missingConds: fehlendes Einzelsymbol (Leuchtturm: Buch + 3 Füße)', () => {
  const conds = [{ sym: SYM.B }, { sym: SYM.COUNT, n: 3 }];
  const faces = [f(SYM.COUNT, 3), f(SYM.C), f(SYM.C), f(SYM.COUNT, 1), f(SYM.COUNT, 3)];
  assert.deepEqual(missingConds(conds, faces), { conds: [{ sym: SYM.B }], together: false });
  assert.equal(missingConds(conds, [...faces, f(SYM.B)]), null);
});

test('missingConds: Fehlbetrag beim Zählsymbol', () => {
  const m = missingConds([{ sym: SYM.COUNT, n: 5 }], [f(SYM.COUNT, 2), f(SYM.B)]);
  assert.deepEqual(m, { conds: [{ sym: SYM.COUNT, n: 3 }], together: false });
});

test('missingConds: zweites gleiches Symbol fehlt', () => {
  const m = missingConds([{ sym: SYM.B }, { sym: SYM.B }], [f(SYM.B), f(SYM.COUNT, 3)]);
  assert.deepEqual(m, { conds: [{ sym: SYM.B }], together: false });
});

test('missingConds: Joker wird nur einmal gezählt, Fehlbetrag neben Einzelsymbol', () => {
  assert.deepEqual(missingConds([{ sym: SYM.B }, { sym: SYM.C }], [f(SYM.WILD)]).conds, [{ sym: SYM.C }]);
  const m = missingConds([{ sym: SYM.B }, { sym: SYM.COUNT, n: 4 }], [f(SYM.WILD), f(SYM.COUNT, 2)]);
  assert.deepEqual(m.conds, [{ sym: SYM.COUNT, n: 2 }]);
});

test('Vibrationsmuster: kein Impuls kürzer als 35 ms', () => {
  for (const [k, p] of Object.entries(PATTERNS)) p.forEach((ms, i) => i % 2 === 0 && assert.ok(ms >= 35, `${k}: ${ms} ms`));
});
