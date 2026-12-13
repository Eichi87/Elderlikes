import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, RuleError, openTasks, trophyTotal } from '../engine/index.js';
import { loadBuiltin, setFaces, A } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');

/** Kontrollierter Startzustand: Spieler 1 am Zug, kein Ereignis, Abenteuer `id` auf Platz 0. */
function setup(id = 'wachturm', opts = {}) {
  const s = createGame(pack, { seed: 7, characters: ['ilsa', 'odran'], ...opts });
  s.turn.index = 0;
  s.turn.phase = 'move';
  s.event = null;
  s.locks = {};
  s.clock = 0;
  s.doom = 0;
  s.keys = 0;
  s.board[0] = { uid: 'slotA', id, portal: false, monsters: [] };
  for (const p of s.players) {
    p.items = [];
    p.clues = 0;
    p.location = 'base';
  }
  return s;
}

const throwsCode = (fn, code) => assert.throws(fn, (e) => e instanceof RuleError && e.code === code);

test('Gleicher Seed ergibt identischen Spielverlauf', () => {
  const run = () => {
    let s = createGame(pack, { seed: 42, characters: [null, null] });
    for (let i = 0; i < 300 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    return JSON.stringify(s);
  };
  assert.equal(run(), run());
});

test('Zug: Bewegung, Würfeln, eine Aufgabe pro Wurf', () => {
  let s = setup('wachturm');
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  assert.equal(s.turn.phase, 'action');
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_c', A(3), 'sym_d', 'sym_b', A(1), A(1)]);
  const dice = s.turn.attempt.dice.map((d) => d.inst);
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [dice[0], dice[1]] });
  assert.deepEqual(s.turn.attempt.solved, ['t0']);
  // Zweite Aufgabe im selben Wurf ist nicht erlaubt
  throwsCode(() => apply(s, pack, { type: 'solve', task: 't1', dice: [dice[2], dice[3]] }), 'notRolled');
});

test('Reihenfolge-Flag erzwingt die Aufgabenreihenfolge', () => {
  let s = setup('kapelle');
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  assert.deepEqual(openTasks(s, pack).map((t) => t.key), ['t0']);
  setFaces(s, [A(3), 'sym_b', 'sym_b', A(1), A(1), A(1)]);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  throwsCode(() => apply(s, pack, { type: 'solve', task: 't1', dice: [d[0]] }), 'taskNotOpen');
});

test('Erfolg: Belohnung, Trophäe, Abenteuer wird ersetzt, Uhr rückt vor', () => {
  let s = setup('wachturm');
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_c', A(3), 'sym_d', 'sym_b', A(1), A(1)]);
  let d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [d[0], d[1]] });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_d', 'sym_b', A(1), A(1)]);
  d = s.turn.attempt.dice.filter((x) => x.st === 'pool').map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't1', dice: [d[0], d[1]] });
  assert.equal(s.keys, 1);
  assert.equal(s.players[0].trophies.length, 1);
  assert.equal(trophyTotal(s.players[0]), 2);
  assert.notEqual(s.board[0] && s.board[0].id, 'wachturm');
  assert.equal(s.players[0].location, 'base');
  assert.equal(s.clock, 1);
  assert.equal(s.turn.index, 1);
});

test('Fehlwurf: Terror vor dem Ablegen, letzter Würfel führt zum Scheitern mit Strafe', () => {
  let s = setup('wachturm');
  const p0 = s.players[0];
  const sanity = p0.sanity;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_d', A(1), A(1), A(1), A(1), A(1)]);
  s = apply(s, pack, { type: 'fail', discard: s.turn.attempt.dice[1].inst });
  assert.equal(s.players[0].sanity, sanity - 1, 'Terroreffekt');
  assert.equal(s.turn.attempt.dice.filter((d) => d.st === 'pool').length, 5);
  for (let k = 0; k < 5; k++) {
    s = apply(s, pack, { type: 'roll' });
    setFaces(s, new Array(6).fill(A(1)));
    const pool = s.turn.attempt ? s.turn.attempt.dice.filter((d) => d.st === 'pool') : [];
    s = apply(s, pack, { type: 'fail', discard: pool[0].inst });
  }
  // Strafe: 1 Seele (zusätzlich zum Terror), Spieler bleibt auf dem Abenteuer
  assert.equal(s.players[0].sanity, sanity - 2);
  assert.equal(s.players[0].location, 'slotA');
  assert.equal(s.turn.index, 1);
});

test('Fokussieren: gesicherter Würfel zählt im späteren Wurf mit', () => {
  let s = setup('zisterne');
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, [A(3), A(1), 'sym_c', 'sym_c', 'sym_c', 'sym_c']);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'fail', discard: d[2], focus: d[0] });
  assert.equal(s.turn.attempt.kept.length, 1);
  // Zweites Fokussieren im selben Zug ist verboten
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, [A(1), 'sym_c', 'sym_c', 'sym_c']);
  const pool = s.turn.attempt.dice.filter((x) => x.st === 'pool').map((x) => x.inst);
  throwsCode(() => apply(s, pack, { type: 'fail', discard: pool[1], focus: pool[0] }), 'focusUsed');
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [pool[0]], kept: [d[0]] });
  assert.ok(s.turn.attempt.solved.includes('t0'));
});

test('Helfen: Würfel liegt beim Helfer, Helfer verliert bei Scheitern 1', () => {
  let s = setup('zisterne');
  s.players[1].location = 'slotA';
  const helper = s.players[1];
  const before = helper.health + helper.sanity;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, [A(3), A(1), 'sym_c', 'sym_c', 'sym_c', 'sym_c']);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'fail', discard: d[2], assist: { pid: 'p2', die: d[0] } });
  assert.equal(s.turn.attempt.kept[0].pid, 'p2');
  s = apply(s, pack, { type: 'giveUp' });
  assert.equal(s.players[1].health + s.players[1].sanity, before - 1);
});

test('Uhr: Mitternacht nach vier Zügen, neues Ereignis, Tagesfähigkeiten frei', () => {
  let s = setup();
  s.players[1].perDay = { ability: true };
  for (let k = 0; k < 4; k++) {
    s = apply(s, pack, { type: 'move', to: 'base' });
    s = apply(s, pack, { type: 'base', action: 'rest' });
  }
  assert.equal(s.clock, 0);
  assert.ok(s.event, 'neues Ereignis gezogen');
  assert.ok(s.log.some((l) => l.key === 'midnight'));
  assert.deepEqual(s.players[1].perDay, {});
});

test('Aufgabe mit Zeitkosten stellt die Uhr vor', () => {
  let s = setup('archiv');
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', A(1), A(1), A(1), A(1), A(1)]);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't1', dice: [d[0]] });
  assert.equal(s.clock, 1);
});

test('Kosten dürfen nicht auf 0 führen', () => {
  let s = setup('kapelle');
  s.players[0].sanity = 1;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', 'sym_b', A(3), A(1), A(1), A(1)]);
  let d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [d[0], d[1]] });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, [A(3), A(1), A(1), A(1)]);
  d = s.turn.attempt.dice.filter((x) => x.st === 'pool').map((x) => x.inst);
  throwsCode(() => apply(s, pack, { type: 'solve', task: 't1', dice: [d[0]] }), 'costTooHigh');
});

test('Sieg durch Siegel', () => {
  let s = setup('archiv');
  s.keys = s.boss.keysNeeded - 2;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', A(3), A(1), 'sym_b', A(1), A(1)]);
  let d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [d[0], d[1], d[2]] });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', A(1), A(1)]);
  d = s.turn.attempt.dice.filter((x) => x.st === 'pool').map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 't1', dice: [d[0]] });
  assert.equal(s.result, 'won');
  throwsCode(() => apply(s, pack, { type: 'roll' }), 'gameOver');
});

test('Volle Verhängnisleiste weckt den Erzfeind; Endkampf entfernt Verhängnis', () => {
  let s = setup('wachturm');
  s.doom = s.boss.doomMax - 1;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, new Array(6).fill(A(1)));
  // Aufgeben → Strafe (1 Seele), dann manuell Verhängnis über Schmiede-Strafe simulieren
  s.board[0] = { uid: 'slotA', id: 'schmiede', portal: false, monsters: [] };
  s = apply(s, pack, { type: 'giveUp' });
  assert.equal(s.boss.awake, true);
  assert.equal(s.doom, s.boss.doomMax);
  assert.equal(s.board.length, 0);
  assert.equal(s.turn.attempt.target, 'boss');
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_c', 'sym_c', A(3), A(1), A(1), A(1)]);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 'boss', dice: [d[0], d[1], d[2]] });
  assert.equal(s.doom, s.boss.doomMax - 1);
});

test('Niederlage, wenn im Endkampf alle Figuren verloren sind', () => {
  let s = setup('wachturm');
  s.boss.awake = true;
  s.board = [];
  s.doom = 5;
  for (const p of s.players) {
    p.location = 'boss';
    p.health = 1;
  }
  s.clock = 3;
  s.turn.phase = 'action';
  s.turn.attempt = { target: 'boss', dice: [{ inst: 'die_base#0', die: 'die_base', face: null, st: 'pool' }], kept: [], solved: [], rolled: false, roll: 0, perRoll: {}, assistedRoll: false, assisters: [], forceFail: false, done: null };
  s = apply(s, pack, { type: 'giveUp' });
  // Mitternacht: Angriff kostet jeder Figur 1 Lebenskraft → alle verloren
  assert.equal(s.result, 'lost');
});

test('Gesperrter Würfel steht nicht zur Verfügung und wird zu Mitternacht frei', () => {
  let s = setup();
  s.event = { uid: 'ev1', id: 'kalte-schmiede' };
  s.locks = { 'die_bonus_1#0': ['ev1'] };
  s.players[0].items = [{ uid: 'it1', id: 'fackel' }];
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  throwsCode(() => apply(s, pack, { type: 'useItem', uid: 'it1' }), 'dieUnavailable');
  s = apply(s, pack, { type: 'giveUp' });
  for (let k = 0; k < 3; k++) {
    s = apply(s, pack, { type: 'move', to: 'base' });
    s = apply(s, pack, { type: 'base', action: 'rest' });
  }
  assert.ok(!(s.locks['die_bonus_1#0'] || []).includes('ev1'));
});

test('Monster: besiegtes Monster wird Trophäe, auch wenn das Abenteuer scheitert', () => {
  let s = setup('zisterne');
  s.board[0].monsters.push({ uid: 'm1', id: 'nebelwolf', slot: 0, defeated: false });
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_c', A(1), A(1), A(1), A(1), A(1)]);
  const d = s.turn.attempt.dice.map((x) => x.inst);
  s = apply(s, pack, { type: 'solve', task: 'mm1', dice: [d[0]] });
  s = apply(s, pack, { type: 'giveUp' });
  assert.ok(s.players[0].trophies.some((t) => t.kind === 'monster' && t.id === 'nebelwolf'));
  assert.equal(s.board[0].monsters.length, 0);
});

test('Basis: Siegel für 10 Trophäen kaufen, Überzahlung verfällt', () => {
  let s = setup();
  s.players[0].trophies = [
    { kind: 'adventure', id: 'archiv', value: 3 },
    { kind: 'adventure', id: 'archiv', value: 3 },
    { kind: 'adventure', id: 'archiv', value: 3 },
    { kind: 'adventure', id: 'wachturm', value: 2 },
  ];
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'shop', item: 'key' });
  assert.equal(s.keys, 1);
  assert.equal(s.players[0].trophies.length, 0);
});

test('Verschlungen: Verhängnis +1, neue Figur übernimmt', () => {
  let s = createGame(pack, { seed: 3, characters: ['ilsa'] });
  s.turn.phase = 'move';
  s.event = null;
  s.doom = 0;
  s.players[0].health = 1;
  s.board[0] = { uid: 'slotA', id: 'zisterne', portal: false, monsters: [] };
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'giveUp' });
  assert.equal(s.doom, 1);
  assert.equal(s.players[0].characterId, 'odran');
  assert.equal(s.players[0].eliminated, false);
});

test('Simulation: 100 Partien laufen ohne Regelfehler zu Ende', () => {
  for (let seed = 1; seed <= 100; seed++) {
    let s = createGame(pack, { seed, characters: [null, null] });
    let steps = 0;
    while (!s.result && steps < 4000) {
      s = apply(s, pack, chooseAction(s, pack));
      steps++;
    }
    assert.ok(s.result, `Partie ${seed} endet`);
  }
});

test('Statistik für den Endbildschirm zählt mit, unabhängig von der Verlaufslänge', () => {
  let s = createGame(pack, { seed: 3, characters: [null, null] });
  for (let i = 0; i < 6000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
  assert.ok(s.result, 'Partie endet');
  const count = (key) => s.log.filter((e) => e.key === key).length;
  const st = s.stats;
  assert.ok(st.adventureWon + (st.adventureFailed || 0) > 0);
  // Solange der Verlauf nicht gekürzt wurde, stimmen Zähler und Verlauf überein.
  if (s.logCount === s.log.length) for (const k of ['adventureWon', 'adventureFailed', 'devoured']) assert.equal(st[k] || 0, count(k));
  else for (const k of ['adventureWon', 'adventureFailed']) assert.ok((st[k] || 0) >= count(k));
});

test('Abenteuerstapel: aufgebraucht wird neu gemischt, es liegen immer 6 verschiedene Abenteuer aus', () => {
  // Das Testpaket hat genau 6 normale Abenteuer: Der Stapel ist schon nach dem Aufbau leer.
  let reshuffled = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    let s = createGame(pack, { seed, characters: [null, null] });
    assert.equal(s.decks.adventure.length, 0);
    for (let i = 0; i < 2000 && !s.result; i++) {
      s = apply(s, pack, chooseAction(s, pack));
      // Im Endkampf liegen keine Abenteuer mehr aus.
      if (s.boss.awake) break;
      const normal = s.board.filter((sl) => sl && !sl.portal);
      assert.equal(normal.length, 6, `Seed ${seed}, Schritt ${i}: ${normal.length} Abenteuer ausgelegt`);
      const ids = s.board.filter(Boolean).map((sl) => sl.id);
      assert.equal(new Set(ids).size, ids.length, `Seed ${seed}, Schritt ${i}: doppeltes Abenteuer ${ids}`);
      for (const deck of ['adventure', 'portal']) assert.equal(new Set(s.decks[deck]).size, s.decks[deck].length, `Stapel ${deck} enthält Doppelte`);
    }
    reshuffled += s.log.filter((e) => e.key === 'deckReshuffled').length;
  }
  assert.ok(reshuffled > 0, 'Der Stapel wurde nie neu gemischt');
});

test('Leere Abenteuerplätze aus alten Spielständen werden zu Zugbeginn aufgefüllt', () => {
  let s = createGame(pack, { seed: 9, characters: [null] });
  s.board[2] = null;
  s.board[4] = null;
  for (let i = 0; i < 400 && !s.result && s.board.slice(0, 6).some((x) => !x); i++) s = apply(s, pack, chooseAction(s, pack));
  assert.ok(s.board.slice(0, 6).every(Boolean), 'Plätze wurden nicht aufgefüllt');
});
