// Uhr über Mitternacht hinaus (0.16.1): Aufgabe mit Zeitkosten plus Zugende, Ereignis „Uhr +1“ (§9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, CLOCK_STEPS } from '../engine/index.js';
import { turnsToMidnight, clockStep, handAngles } from '../ui/news.js';
import { fixturePack, setFaces, A } from './helpers.mjs';

// Ein Abenteuer mit genau einer Aufgabe: ein Siegel plus Zeitkosten.
const pack = await fixturePack();
pack.adventures = pack.adventures.map((a) => (a.id === 'archiv' ? { ...a, tasks: [{ conds: [{ sym: 'sym_b' }, { cost: 'clock' }] }], midnight: [] } : a));

function setup(clock) {
  const s = createGame(pack, { seed: 7, characters: ['ilsa', 'odran'] });
  s.turn.index = 0;
  s.turn.phase = 'move';
  s.event = null;
  s.locks = {};
  s.clock = clock;
  s.pending = [];
  s.board[0] = { uid: 'slotA', id: 'archiv', portal: false, monsters: [] };
  for (const p of s.players) p.location = 'base';
  return s;
}

function solveClockTask(s) {
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', A(1), A(1), A(1), A(1), A(1)]);
  const d = s.turn.attempt.dice.find((x) => x.st === 'pool');
  return apply(s, pack, { type: 'solve', task: 't0', dice: [d.inst] });
}

test('Letzte Aufgabe mit Zeitkosten um IX: Uhr XII, Zugende III, Mitternacht genau einmal (Regelheft: „XII oder später“)', () => {
  const prev = setup(3);
  const n0 = prev.log.length;
  const s = solveClockTask(prev);
  const fresh = s.log.slice(n0);
  assert.ok(fresh.some((e) => e.key === 'adventureWon'), 'Abenteuer bestanden');
  assert.equal(fresh.filter((e) => e.key === 'midnight').length, 1, 'genau eine Mitternacht');
  assert.equal(s.clock, 1, 'Uhr steht auf III');
  assert.equal(turnsToMidnight(s, CLOCK_STEPS), 3);
  // Einblendung: Zeiger läuft von IX über XII (Halt) bis III, Text „zusätzlich vorgestellt“.
  const step = clockStep(prev, s, fresh, CLOCK_STEPS);
  assert.deepEqual(step, { from: 1, to: 3, midnight: true, turnEnd: true, ahead: true });
  assert.deepEqual(handAngles(step.to, step.from, CLOCK_STEPS), { from: 270, to: 450, mid: 360 });
});

test('Aufgabe mit Zeitkosten mitten im Zug erreicht XII: Mitternacht erst am Zugende, Anzeige „am Zugende“', () => {
  const s0 = setup(3);
  // Zwei Aufgaben: die mit Zeitkosten zuerst, das Abenteuer läuft weiter.
  s0.board[0].id = 'archiv';
  const p2 = structuredClone(pack);
  const pk = p2.adventures.find((a) => a.id === 'archiv');
  pk.tasks = [{ conds: [{ sym: 'sym_b' }, { cost: 'clock' }] }, { conds: [{ sym: 'sym_b' }] }];
  let s = apply(s0, p2, { type: 'move', to: 'slotA' });
  s = apply(s, p2, { type: 'roll' });
  setFaces(s, ['sym_b', A(1), A(1), A(1), A(1), A(1)]);
  const prev = s;
  const n0 = s.log.length;
  const d = s.turn.attempt.dice.find((x) => x.st === 'pool');
  s = apply(s, p2, { type: 'solve', task: 't0', dice: [d.inst] });
  assert.equal(s.clock, 0);
  assert.ok(!s.log.slice(n0).some((e) => e.key === 'midnight'), 'noch keine Mitternacht');
  assert.equal(turnsToMidnight(s, CLOCK_STEPS), 1, 'schlägt am Zugende, nicht „noch 4“');
  const step = clockStep(prev, s, s.log.slice(n0), CLOCK_STEPS);
  assert.deepEqual(step, { from: 1, to: 4, midnight: false, turnEnd: false, ahead: false });
  assert.deepEqual(handAngles(step.to, step.from, CLOCK_STEPS), { from: 270, to: 360, mid: null });
});

test('Ereignis mit „Uhr +1“ zu Mitternacht: Uhr steht danach auf III, Zeiger hält erst bei XII', () => {
  const p2 = structuredClone(pack);
  p2.events = p2.events.map((e) => ({ ...e, immediate: [{ type: 'advanceClock', n: 1 }], rules: undefined }));
  const prev = setup(3);
  const n0 = prev.log.length;
  let s = apply(prev, p2, { type: 'move', to: 'base' });
  s = apply(s, p2, { type: 'base', action: 'rest' });
  const fresh = s.log.slice(n0);
  assert.equal(fresh.filter((e) => e.key === 'midnight').length, 1);
  assert.equal(s.clock, 1);
  const step = clockStep(prev, s, fresh, CLOCK_STEPS);
  assert.equal(step.ahead, true);
  assert.equal(step.to, 3);
  assert.equal(handAngles(step.to, step.from, CLOCK_STEPS).mid, 360);
});

test('Normale Mitternacht und normaler Zug: kein Halt bei XII', () => {
  assert.deepEqual(handAngles(4, 1, CLOCK_STEPS), { from: 270, to: 360, mid: null });
  assert.deepEqual(handAngles(3, 4, CLOCK_STEPS), { from: 0, to: 90, mid: null });
  assert.deepEqual(handAngles(2, 3, CLOCK_STEPS), { from: 90, to: 180, mid: null });
});

// 0.35.2: Uhr über Mitternacht hinaus vorgestellt – der „vergangene“ Bogen darf nicht als Großbogen um einen
// falschen Mittelpunkt gezeichnet werden (grüner Kreis neben der Uhr in der Mitternacht-Einblendung).
test('Bogen der Uhr bleibt nach Mitternacht im Zifferblatt', async () => {
  const { arcPath } = await import('../ui/news.js');
  const { to } = handAngles(3, 1, CLOCK_STEPS);
  assert.equal(to, 450);
  assert.equal(arcPath(44, 0, to % 360), arcPath(44, 0, 90));
  assert.match(arcPath(44, 0, 90), / 0 0 1 /);
  assert.match(arcPath(44, 0, 270), / 0 1 1 /);
  assert.equal(arcPath(44, 0, 0), '');
  // Spannen ab 360° ergeben einen vollen Kreis um die Mitte, nie einen versetzten.
  assert.match(arcPath(44, 0, 450), /^M50 6\.00 A44 44 0 1 1 50 94\.00/);
});
