// Echte Würfel am Tisch (Option tableDice, ab 0.5.0): Augen kommen mit der Aktion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, diceNeeded, RuleError } from '../engine/index.js';
import { loadBuiltin } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');
const faces = (id) => pack.dice.dice[id].faces;

function setup(tableDice = true) {
  const s = createGame(pack, { seed: 3, characters: ['ilsa'], options: { tableDice } });
  s.turn.phase = 'move';
  s.event = null;
  s.pending = [];
  s.board[0] = { uid: 'slotA', id: 'zisterne', portal: false, monsters: [] };
  s.players[0].location = 'base';
  return s;
}

test('diceNeeded nennt die Würfel eines Wurfs, ohne Option nichts', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  const need = diceNeeded(s, pack, { type: 'roll' });
  assert.equal(need.length, s.turn.attempt.dice.filter((d) => d.st === 'pool').length);
  assert.ok(need.every((d) => d === 'die_base'));
  assert.deepEqual(diceNeeded(s, pack, { type: 'move', to: 'base' }), []);
  let o = setup(false);
  o = apply(o, pack, { type: 'move', to: 'slotA' });
  assert.deepEqual(diceNeeded(o, pack, { type: 'roll' }), []);
});

test('Eingegebene Augen werden zur Würfelseite mit derselben Nummer', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  const n = diceNeeded(s, pack, { type: 'roll' }).length;
  const pips = [1, 2, 3, 4, 5, 6].slice(0, n);
  const rng = s.rng;
  s = apply(s, pack, { type: 'roll', faces: pips });
  const pool = s.turn.attempt.dice.filter((d) => d.st === 'pool');
  pool.forEach((d, i) => {
    assert.equal(d.face.pip, pips[i]);
    assert.equal(d.face.sym, faces(d.die)[pips[i] - 1].sym);
  });
  assert.equal(s.rng, rng, 'kein Zufall verbraucht');
});

test('Fehlende oder ungültige Augen werden abgelehnt', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  assert.throws(() => apply(s, pack, { type: 'roll', faces: [1, 2] }), RuleError);
  assert.throws(() => apply(s, pack, { type: 'roll', faces: [7, 1, 1, 1, 1, 1] }), RuleError);
});

test('Suchen in der Basis nimmt ebenfalls die eingegebenen Augen', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'base' });
  const need = diceNeeded(s, pack, { type: 'base', action: 'search' });
  assert.deepEqual(need, ['die_base']);
  s = apply(s, pack, { type: 'base', action: 'search', faces: [4] });
  const e = s.log.filter((l) => l.key === 'searched').pop();
  assert.ok(e, 'Suche protokolliert');
});
