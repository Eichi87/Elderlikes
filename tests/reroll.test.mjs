// Hinweis-Neuwurf (§6.4): ohne Auswahl werden alle Würfel des Wurfs neu geworfen (ab 0.11.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, diceNeeded } from '../engine/index.js';
import { loadBuiltin } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');

function rolled(options = {}) {
  let s = createGame(pack, { seed: 3, characters: ['ilsa'], options });
  s.turn.phase = 'move';
  s.event = null;
  s.pending = [];
  s.board[0] = { uid: 'slotA', id: 'zisterne', portal: false, monsters: [] };
  s.players[0].location = 'base';
  s.players[0].clues = 2;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  return apply(s, pack, { type: 'roll' });
}

const pool = (s) => s.turn.attempt.dice.filter((d) => d.st === 'pool');

test('all: true wirft jeden Würfel des Wurfs neu und kostet genau 1 Hinweis', () => {
  const s = rolled();
  const n = pool(s).length;
  assert.ok(n > 1);
  const need = diceNeeded(rolled({ tableDice: true }), pack, { type: 'reroll', all: true });
  assert.equal(need.length, n, 'alle Würfel werden geworfen');
  const next = apply(s, pack, { type: 'reroll', all: true });
  assert.equal(next.players[0].clues, 1);
  assert.equal(pool(next).length, n);
  assert.equal(next.log.at(-1).key, 'rerolled');
});

test('Auswahl wirft weiterhin nur die gewählten Würfel neu', () => {
  const s = rolled({ tableDice: true });
  const first = pool(s)[0].inst;
  assert.equal(diceNeeded(s, pack, { type: 'reroll', dice: [first] }).length, 1);
});

test('Ohne Auswahl und ohne all bleibt der Neuwurf ein Fehler', () => {
  const s = rolled();
  assert.throws(() => apply(s, pack, { type: 'reroll', dice: [] }));
  assert.equal(s.players[0].clues, 2);
});
