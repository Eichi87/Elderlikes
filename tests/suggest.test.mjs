// Vorschläge für Gegenstände und Fähigkeiten beim Würfeln (ab 0.11.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, suggestUses, canApply } from '../engine/index.js';
import { loadBuiltin, setFaces, A } from './helpers.mjs';

const pack = await loadBuiltin('kingsport');

function at(place, character = 'ezra', items = []) {
  let s = createGame(pack, { seed: 5, characters: [character] });
  s.turn.phase = 'move';
  s.event = null;
  s.locks = {}; // Ereignis des Aufbaus kann einen Würfel sperren (ab 0.35.0 hat jedes Ereignis einen Dauer-Teil).
  s.pending = [];
  s.board[0] = { uid: 'slotA', id: place, portal: false, monsters: [] };
  s.players[0].location = 'base';
  s.players[0].items = items.map((id, i) => ({ uid: 'it' + i, id }));
  s.players[0].clues = 0;
  return apply(s, pack, { type: 'move', to: 'slotA' });
}
const rolled = (s, faces) => setFaces(apply(s, pack, { type: 'roll' }), faces);
const reasons = (s) => suggestUses(s, pack).map((g) => `${g.uid || 'ability'}:${g.reason}`);

test('Vor dem Wurf: Zusatzwürfel von Verbündeten (pro Tag) wird vorgeschlagen', () => {
  const s = at('bootsschuppen', 'ezra', ['konstabler-malloy']);
  assert.deepEqual(reasons(s), ['it0:moreDice']);
});

test('Fähigkeit „Zusatzwürfel“ wird vor dem Wurf vorgeschlagen, danach nicht mehr', () => {
  const s = at('bootsschuppen', 'vivian');
  assert.deepEqual(reasons(s), ['ability:moreDice']);
  assert.deepEqual(reasons(rolled(s, ['sym_d', 'sym_d', 'sym_d', 'sym_d'])), []);
});

test('Seite ändern wird nur vorgeschlagen, wenn danach eine Aufgabe passt', () => {
  const s = at('wrack', 'ezra', ['fernrohr']);
  // A1 + A1 + D: mit Fernrohr wird D zu B → Aufgabe „2× A + B“ lösbar.
  const r = rolled(s, [A(1), A(1), 'sym_d', 'sym_d', 'sym_d', 'sym_d']);
  const sug = suggestUses(r, pack);
  assert.equal(sug.length, 1);
  assert.equal(sug[0].reason, 'solve');
  assert.ok(canApply(r, pack, sug[0].action));
  const after = apply(r, pack, sug[0].action);
  assert.equal(after.turn.attempt.dice.find((d) => d.inst === sug[0].die).face.sym, 'sym_b');
  // Passt schon eine Aufgabe, gibt es keinen Vorschlag.
  assert.deepEqual(reasons(rolled(s, [A(1), A(1), 'sym_b', 'sym_d', 'sym_d', 'sym_d'])), []);
  // Hilft das Ändern nicht (zu wenig A), auch nicht.
  assert.deepEqual(reasons(rolled(s, ['sym_d', 'sym_d', 'sym_d', 'sym_d', 'sym_d', 'sym_d'])), []);
});

test('Kostenloser Neuwurf nennt nur die nutzlosen Würfel', () => {
  const s = at('wrack', 'ezra', ['student']);
  const r = rolled(s, [A(1), 'sym_d', 'sym_d', 'sym_d', 'sym_d', 'sym_d']);
  const sug = suggestUses(r, pack);
  assert.deepEqual(sug.map((g) => g.reason), ['reroll']);
  const first = r.turn.attempt.dice.find((d) => d.st === 'pool').inst;
  assert.ok(!sug[0].action.dice.includes(first), 'nützlicher Würfel bleibt liegen');
  assert.equal(sug[0].action.dice.length, 5);
});

test('Monster am Ort: Gegenstand zum Besiegen wird vorgeschlagen', () => {
  let s = at('raeucherei', 'ezra', ['muschelamulett']);
  s.board[0].monsters.push({ uid: 'm1', id: 'ghul', slot: 0, defeated: false });
  const sug = suggestUses(s, pack);
  assert.deepEqual(sug.map((g) => g.reason), ['monster']);
  assert.equal(sug[0].action.monster, 'm1');
});

test('Heilen erst, wenn ein Wert auf 1 steht', () => {
  const s = at('bootsschuppen', 'ezra', ['verbandskasten']);
  assert.deepEqual(reasons(s), []);
  s.players[0].health = 1;
  assert.deepEqual(reasons(s), ['it0:heal']);
});
