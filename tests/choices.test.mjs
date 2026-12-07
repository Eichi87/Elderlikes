// Spielerentscheidungen (Monsterplatz, Ersatzfigur) und Ellenbogen-Modus (ab 0.4.0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, RuleError, pendingChoice, fameRanking, MEAN_KEY_FAME } from '../engine/index.js';
import { loadBuiltin, setFaces, A } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');
const arkham = await loadBuiltin('kingsport');
const throwsCode = (fn, code) => assert.throws(fn, (e) => e instanceof RuleError && e.code === code);

function setup(options = {}, id = 'wachturm') {
  const s = createGame(pack, { seed: 7, characters: ['ilsa', 'odran'], options });
  s.turn.index = 0;
  s.turn.phase = 'move';
  s.event = null;
  s.locks = {};
  s.clock = 0;
  s.doom = 0;
  s.keys = 0;
  s.pending = [];
  s.board[0] = { uid: 'slotA', id, portal: false, monsters: [] };
  for (const p of s.players) {
    p.items = [];
    p.clues = 0;
    p.location = 'base';
  }
  return s;
}

/** Spielfeld mit drei freien Monsterplätzen (Zisterne, Schmiede, Stall). */
function boardWithSlots(s) {
  s.board = [
    { uid: 'z', id: 'zisterne', portal: false, monsters: [] },
    { uid: 's', id: 'schmiede', portal: false, monsters: [] },
    { uid: 'p', id: 'pferdestall', portal: false, monsters: [] },
    { uid: 'w', id: 'wachturm', portal: false, monsters: [] },
    { uid: 'k', id: 'kapelle', portal: false, monsters: [] },
    { uid: 'a', id: 'archiv', portal: false, monsters: [] },
  ];
  return s;
}

/** Lässt per Terror (Kapelle) ein Monster erscheinen. */
function spawnViaTerror(s) {
  s.board[4] = { uid: 'k', id: 'kapelle', portal: false, monsters: [] };
  s = apply(s, pack, { type: 'move', to: 'k' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_d', 'sym_d', 'sym_d', 'sym_d', 'sym_d', 'sym_d']);
  const at = s.turn.attempt;
  return apply(s, pack, { type: 'fail', discard: at.dice[0].inst });
}

test('Monsterplatz: ohne Option zufällig, keine offene Entscheidung', () => {
  const s = spawnViaTerror(boardWithSlots(setup()));
  assert.equal(pendingChoice(s, pack), null);
  assert.equal(s.board.reduce((n, sl) => n + sl.monsters.length, 0), 1);
});

test('Monsterplatz: mit Option wählt der Spieler, andere Aktionen sind bis dahin gesperrt', () => {
  let s = spawnViaTerror(boardWithSlots(setup({ placeMonsters: true })));
  const c = pendingChoice(s, pack);
  assert.equal(c.type, 'placeMonster');
  assert.deepEqual(c.options.map((o) => o.slot).sort(), ['p', 's', 'z']);
  throwsCode(() => apply(s, pack, { type: 'roll' }), 'pendingChoice');
  throwsCode(() => apply(s, pack, { type: 'choose', slot: 'w', i: null }), 'badTarget');
  s = apply(s, pack, { type: 'choose', slot: 'p', i: 0 });
  assert.equal(pendingChoice(s, pack), null);
  const stall = s.board.find((sl) => sl.uid === 'p');
  assert.equal(stall.monsters.length, 1);
  assert.equal(stall.monsters[0].slot, 0);
  assert.equal(s.board.reduce((n, sl) => n + sl.monsters.length, 0), 1, 'Monster wurde verschoben, nicht verdoppelt');
  assert.ok(s.log.some((e) => e.key === 'monsterPlaced'));
  // Danach geht es normal weiter.
  s = apply(s, pack, { type: 'roll' });
  assert.ok(s.turn.attempt.rolled);
});

test('Monsterplatz: nur ein möglicher Platz, dann keine Rückfrage', () => {
  const s0 = boardWithSlots(setup({ placeMonsters: true }));
  s0.board[0].monsters.push({ uid: 'x1', id: 'irrlicht', slot: 0, defeated: false });
  s0.board[1].monsters.push({ uid: 'x2', id: 'irrlicht', slot: 0, defeated: false });
  s0.monsterPool = ['nebelwolf'];
  const s = spawnViaTerror(s0);
  assert.equal(pendingChoice(s, pack), null);
  assert.equal(s.board.find((sl) => sl.uid === 'p').monsters.length, 1);
});

test('Ersatzfigur: mit Option wählbar, Startausrüstung der gewählten Figur', () => {
  let s = createGame(arkham, { seed: 5, characters: [null, null], options: { chooseCharacter: true } });
  s.pending = [];
  const p = s.players[s.turn.index];
  const before = p.characterId;
  p.health = 1;
  // Kosten oder Strafe: einfach über eine Aktion, die Schaden verursacht – hier direkt per Basis-Suche simuliert.
  s.turn.phase = 'action';
  p.location = 'base';
  p.health = 0;
  s = apply(s, arkham, { type: 'base', action: 'rest' });
  const c = pendingChoice(s, arkham);
  assert.equal(c.type, 'character');
  assert.ok(c.options.length >= 3);
  assert.notEqual(c.current, before);
  const want = c.options[2];
  throwsCode(() => apply(s, arkham, { type: 'move', to: 'base' }), 'pendingChoice');
  s = apply(s, arkham, { type: 'choose', character: want });
  const q = s.players.find((x) => x.id === p.id);
  assert.equal(q.characterId, want);
  assert.equal(q.health, q.maxHealth);
  assert.ok(s.unusedCharacters.includes(c.current), 'vorläufige Figur ist wieder frei');
  assert.ok(!s.unusedCharacters.includes(want));
  assert.equal(pendingChoice(s, arkham), null);
});

test('Ellenbogen-Modus: Beute klauen einmal pro Tag zu Zugbeginn', () => {
  let s = setup({ mean: true });
  s.players[1].items = [{ uid: 'it1', id: 'heiltrank' }];
  throwsCode(() => apply(setup(), pack, { type: 'steal', from: 'p2' }), 'ruleBlocked');
  throwsCode(() => apply(s, pack, { type: 'steal', from: 'p1' }), 'badTarget');
  s = apply(s, pack, { type: 'steal', from: 'p2' });
  assert.equal(s.players[0].items.length, 1);
  assert.equal(s.players[1].items.length, 0);
  assert.ok(s.log.some((e) => e.key === 'stole'));
  s.players[1].items = [{ uid: 'it2', id: 'fackel' }];
  throwsCode(() => apply(s, pack, { type: 'steal', from: 'p2' }), 'usedToday');
});

test('Ellenbogen-Modus: Ruhm für Abenteuer, Hilfe gegen Anteil, Siegel', () => {
  let s = setup({ mean: true });
  s.players[1].location = 'slotA';
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_b', A(1), A(1), A(1), A(1), A(1)]);
  const keep = s.turn.attempt.dice[0].inst;
  s = apply(s, pack, { type: 'fail', discard: s.turn.attempt.dice[1].inst, assist: { pid: 'p2', die: keep } });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_c', A(3), 'sym_d', A(1)]);
  const pool = s.turn.attempt.dice.filter((d) => d.st === 'pool');
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [pool[0].inst, pool[1].inst] });
  s = apply(s, pack, { type: 'roll' });
  setFaces(s, ['sym_d', A(1)]);
  const pool2 = s.turn.attempt.dice.filter((d) => d.st === 'pool');
  s = apply(s, pack, { type: 'solve', task: 't1', dice: [pool2[0].inst], kept: [keep] });
  // Wachturm: 2 Trophäen, Helferin erhält 1, Spieler 1 + Siegel-Ruhm.
  const [p1, p2] = s.players;
  assert.equal(p2.fame, 1);
  assert.equal(p1.fame, 1 + MEAN_KEY_FAME);
  assert.equal(fameRanking(s)[0].id, 'p1');
});

test('Ellenbogen-Modus: Habe verlorener Figuren wird an die anderen verteilt', () => {
  let s = setup({ mean: true });
  s.players[0].items = [{ uid: 'it1', id: 'heiltrank' }, { uid: 'it2', id: 'fackel' }];
  s.players[0].health = 1;
  s = apply(s, pack, { type: 'move', to: 'slotA' });
  s.players[0].health = 0;
  s = apply(s, pack, { type: 'giveUp' });
  const p2 = s.players[1];
  assert.deepEqual(p2.items.map((i) => i.id).sort(), ['fackel', 'heiltrank']);
  assert.equal(s.log.filter((e) => e.key === 'looted').length, 2);
});

test('Simulation mit allen Optionen: 60 Partien laufen ohne Regelfehler zu Ende', () => {
  for (const [pk, n] of [[pack, 2], [arkham, 3]]) {
    for (let seed = 1; seed <= 30; seed++) {
      let s = createGame(pk, { seed, characters: Array(n).fill(null), options: { placeMonsters: true, chooseCharacter: true, mean: true } });
      let steps = 0;
      while (!s.result && steps < 6000) {
        s = apply(s, pk, chooseAction(s, pk));
        steps++;
      }
      assert.ok(s.result, `Partie ${seed} endet`);
    }
  }
});

test('Meldungen nennen den Monsterplatz (für die Anzeige, ab 0.5.1)', () => {
  let s = spawnViaTerror(boardWithSlots(setup()));
  const spawned = s.log.filter((e) => e.key === 'monsterSpawned').pop();
  const placed = s.board.flatMap((sl) => sl.monsters)[0];
  assert.ok('slot' in spawned);
  assert.equal(spawned.slot, placed.slot);
  s = spawnViaTerror(boardWithSlots(setup({ placeMonsters: true })));
  s = apply(s, pack, { type: 'choose', slot: 'p', i: 0 });
  assert.equal(s.log.filter((e) => e.key === 'monsterPlaced').pop().slot, 0);
});
