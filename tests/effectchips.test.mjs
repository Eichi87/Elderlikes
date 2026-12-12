import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectChip, effectChips, effectGood } from '../ui/text.js';

test('Effekt-Marken: Belohnung grün, Strafe rot, Zahl mit Vorzeichen', () => {
  const gain = effectChip({ type: 'gain', res: 'res_clue', amount: 2 });
  assert.match(gain, /class="chip good"/);
  assert.match(gain, /\+2/);
  const lose = effectChip({ type: 'lose', res: 'res_sanity', amount: 1 });
  assert.match(lose, /class="chip bad"/);
  assert.match(lose, /−1/);
  assert.match(effectChip({ type: 'addDoom', n: 1 }), /chip bad/);
  assert.match(effectChip({ type: 'gainKey', n: 1 }), /chip good/);
});

test('Effekt-Marken: kurze Form ohne Namen, Effekte ohne Zahl behalten den Namen', () => {
  assert.doesNotMatch(effectChip({ type: 'gain', res: 'res_clue', amount: 1 }, { short: true }), /fx-name/);
  assert.match(effectChip({ type: 'openPortal' }, { short: true }), /fx-name/);
});

test('Effekt-Marken: jeder Effekttyp ergibt eine Marke mit vollem Text als Beschriftung', () => {
  const types = ['gain', 'lose', 'loseMax', 'healFull', 'drawItem', 'gainKey', 'openPortal', 'spawnMonster', 'addDoom', 'removeDoom', 'addDie', 'failAdventure', 'discardDice', 'advanceClock', 'loseItem'];
  for (const type of types) {
    const html = effectChip({ type, res: 'res_health', amount: 1, n: 1, deck: 'item_common', die: 'die_yellow', sym: 'sym_d', target: 'all' });
    assert.match(html, /^<span class="chip (good|bad)" title="[^"]+" aria-label="[^"]+"/, type);
    assert.match(html, /fx-all/, type);
  }
  assert.equal(effectGood({ type: 'removeDoom' }), true);
  assert.match(effectChips([]), /chip none/);
});
