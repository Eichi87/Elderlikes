// Vereinfachter Ablauf nach einem misslungenen Wurf und Uhr-Meldungen (ab 0.4.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply } from '../engine/index.js';
import { loadBuiltin, setFaces, A } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');

function setup() {
  const s = createGame(pack, { seed: 7, characters: ['ilsa', 'odran'] });
  s.turn.index = 0;
  s.turn.phase = 'move';
  s.event = null;
  s.locks = {};
  s.clock = 0;
  s.pending = [];
  s.board[0] = { uid: 'slotA', id: 'wachturm', portal: false, monsters: [] };
  for (const p of s.players) {
    p.items = [{ uid: 'f' + p.id, id: 'fackel' }];
    p.clues = 0;
    p.location = 'base';
  }
  return s;
}

test('Ohne Angabe wird ein Standardwürfel abgelegt, nie ein Zusatzwürfel oder der behaltene', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'useItem', uid: 'fp1' }); // Zusatzwürfel
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, [A(1), A(1), A(1), A(1), A(1), A(1), A(1)]);
  const pool = s.turn.attempt.dice.filter((d) => d.st === 'pool');
  assert.equal(pool.length, 7);
  const keep = pool[0].inst;
  s = apply(s, pack, { type: 'fail', focus: keep });
  const at = s.turn.attempt;
  const gone = at.dice.filter((d) => d.st === 'gone');
  assert.equal(gone.length, 1);
  assert.equal(gone[0].die, 'die_base');
  assert.notEqual(gone[0].inst, keep);
  assert.ok(at.kept.some((k) => k.inst === keep));
  assert.ok(at.dice.some((d) => d.die === 'die_bonus_1' && d.st === 'pool'), 'Zusatzwürfel bleibt');
});

test('Zugende meldet die Uhr, Rundenbeginn wird gemeldet', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  const tick = s.log.filter((e) => e.key === 'clockTick').pop();
  assert.equal(tick.pos, 1);
  assert.equal(tick.toMidnight, 3);
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.ok(s.log.some((e) => e.key === 'roundStart' && e.round === 2));
});

test('Terror wird nur gemeldet, wenn Karte oder Ereignis einen Terror-Effekt haben', () => {
  const D = { sym: 'sym_d', value: 1 };
  for (const [card, expected] of [['zisterne', false], ['wachturm', true]]) {
    let s = setup();
    s.board[0].id = card;
    s = apply(s, pack, { type: 'move', to: 'slotA' });
    s = apply(s, pack, { type: 'roll' });
    setFaces(s, [D, A(1), A(1), A(1), A(1), A(1)]);
    s = apply(s, pack, { type: 'fail' });
    assert.equal(s.log.some((e) => e.key === 'terror'), expected, card);
  }
});

test('Schritt zurück ist fair: derselbe Zustand würfelt dieselben Augen', () => {
  let s = setup();
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  const before = JSON.parse(JSON.stringify(s));
  const first = apply(s, pack, { type: 'roll' });
  const again = apply(before, pack, { type: 'roll' });
  const faces = (x) => x.turn.attempt.dice.map((d) => d.face);
  assert.deepEqual(faces(again), faces(first));
  assert.deepEqual(again.rng, first.rng);
});
