// Erweiterungs-Bausteine (ab 0.14.0): Auswahl, Beim Betreten, Dilemma, neue Effekte, Mitternachtsreihenfolge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, pendingChoice, openTasks } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack } from './helpers.mjs';

export async function game(mutate, opts = {}) {
  const pack = structuredClone(await fixturePack());
  if (mutate) mutate(pack);
  const s = createGame(pack, { seed: 3, characters: opts.characters || [pack.characters[0].id], options: opts.options });
  return { pack, s, ix: indexPack(pack) };
}

test('choose: geteilte Belohnung fragt, Wahl wirkt', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const p = s.players[0];
  const clues = p.clues;
  applyEffects(s, ix, [{ type: 'choose', options: [[{ type: 'gain', res: 'res_clue', amount: 2 }], [{ type: 'addDoom', n: 1 }]] }], { pid: p.id });
  const c = pendingChoice(s, pack);
  assert.equal(c.type, 'pick');
  assert.equal(c.options.length, 2);
  s = apply(s, pack, { type: 'choose', index: 0 });
  assert.equal(s.players[0].clues, clues + 2);
  assert.equal(pendingChoice(s, pack), null);
});

test('choose: unerfüllbare Strafe ist nicht wählbar, dann gilt die andere sofort', async () => {
  const { s, ix } = await game();
  const p = s.players[0];
  p.items = p.items.filter((i) => ix.items[i.id].deck !== 'ally');
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'choose', options: [[{ type: 'loseItem', deck: 'ally' }], [{ type: 'addDoom', n: 1 }]] }], { pid: p.id });
  assert.equal(s.pending.length, 0);
  assert.equal(s.doom, doom + 1);
});

test('Beim Betreten wirkt beim Hinziehen, nicht beim Stehenbleiben', async () => {
  const { pack, s: s0 } = await game((p) => (p.adventures[0].onEnter = [{ type: 'lose', res: 'res_sanity', amount: 1 }]));
  let s = s0;
  const slot = s.board.find((x) => x.id === pack.adventures[0].id);
  if (!slot) return; // nicht ausgelegt bei diesem Seed
  const san = s.players[0].sanity;
  s = apply(s, pack, { type: 'move', to: slot.uid });
  assert.equal(s.players[0].sanity, san - 1);
  s = apply(s, pack, { type: 'giveUp' });
  s = apply(s, pack, { type: 'move', to: slot.uid });
  assert.equal(s.players[0].sanity, san - 1);
});

test('Dilemma-Ereignis: Gruppe wählt eine Option', async () => {
  const { pack, s: s0 } = await game((p) => {
    p.events[0].options = [[{ type: 'gain', res: 'res_clue', amount: 1, target: 'all' }], [{ type: 'removeDoom', n: 1 }]];
  });
  let s = s0;
  s.decks.event = [pack.events[0].id, ...s.decks.event.filter((i) => i !== pack.events[0].id)];
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  const c = pendingChoice(s, pack);
  assert.equal(c && c.kind, 'event');
  const clues = s.players[0].clues;
  s = apply(s, pack, { type: 'choose', index: 0 });
  assert.equal(s.players[0].clues, clues + 1);
});

test('Expertenereignisse nur mit Option im Stapel', async () => {
  const mut = (p) => (p.events[1].expert = true);
  const a = await game(mut);
  const id = a.pack.events[1].id;
  assert.ok(![...a.s.decks.event, a.s.event.id].includes(id));
  const b = await game(mut, { options: { expertEvents: true } });
  assert.ok([...b.s.decks.event, b.s.event.id].includes(id));
});

test('gain mit target any: Spieler wählt, wer heilt', async () => {
  const { pack, s: s0, ix } = await game(null, { characters: [null, null] });
  let s = s0;
  s.players[1].health = 1;
  applyEffects(s, ix, [{ type: 'gain', res: 'res_health', amount: 1, target: 'any' }], { pid: s.players[0].id });
  const c = pendingChoice(s, pack);
  assert.equal(c.kind, 'player');
  assert.equal(c.options[0].target, s.players[1].id);
  s = apply(s, pack, { type: 'choose', index: 0 });
  assert.equal(s.players[1].health, 2);
});

test('skipClock: Uhr rückt in diesem Zug nicht vor', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const clock = s.clock;
  s = apply(s, pack, { type: 'move', to: 'base' });
  applyEffects(s, ix, [{ type: 'skipClock' }], { pid: s.players[0].id });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.clock, clock);
});

test('returnMonster und loseKey', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'spawnMonster' }], { pid: 'p1' });
  const pool = s.monsterPool.length;
  applyEffects(s, ix, [{ type: 'returnMonster' }], { pid: 'p1' });
  assert.equal(s.monsterPool.length, pool + 1);
  assert.ok(!s.board.some((sl) => sl.monsters.length));
  s.keys = 1;
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'loseKey' }, { type: 'loseKey' }], { pid: 'p1' });
  assert.equal(s.keys, 0);
  assert.equal(s.doom, doom + 1);
});

test('Aufgabe mit Verhängnis als Folge', async () => {
  const { pack, s: s0 } = await game((p) => {
    for (const a of p.adventures) a.tasks = [{ conds: [{ sym: 'sym_a', n: 1 }, { cost: 'doom', n: 1 }] }];
  });
  let s = apply(s0, pack, { type: 'move', to: s0.board[0].uid });
  s = apply(s, pack, { type: 'roll' });
  const d = s.turn.attempt.dice.find((x) => x.st === 'pool');
  d.face = { sym: 'sym_a', value: 1 };
  const doom = s.doom;
  s = apply(s, pack, { type: 'solve', task: 't0', dice: [d.inst] });
  assert.equal(s.doom, doom + 1);
});

test('Monster mit Reihenfolgepfeil macht die Karte geordnet; Monster und Erzfeind mit Mitternacht', async () => {
  const { pack, s: s0, ix } = await game((p) => {
    for (const m of p.monsters) {
      m.ordered = true;
      m.midnight = [{ type: 'lose', res: 'res_sanity', amount: 1 }];
    }
    p.bosses[0].midnight = [{ type: 'lose', res: 'res_health', amount: 1 }];
  });
  let s = s0;
  applyEffects(s, ix, [{ type: 'spawnMonster' }], { pid: 'p1' });
  const slot = s.board.find((sl) => sl.monsters.length);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  assert.equal(openTasks(s, pack).length, 1);
  s = apply(s, pack, { type: 'giveUp' });
  // Mitternacht auslösen
  const p0 = { h: s.players[0].health, s: s.players[0].sanity };
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  const keys = s.log.map((e) => e.key);
  assert.ok(keys.includes('midnight'));
  assert.ok(s.players[0].health <= p0.h - 1 || s.log.some((e) => e.key === 'devoured'));
});

test('KI kommt mit Auswahlen durch ganze Partien', async () => {
  const { pack, s: s0 } = await game((p) => {
    p.adventures.forEach((a, i) => {
      if (i % 2) a.reward = [{ type: 'choose', options: [[{ type: 'gain', res: 'res_clue', amount: 1 }], [{ type: 'gain', res: 'res_health', amount: 1, target: 'any' }]] }];
      a.onEnter = [{ type: 'returnMonster' }];
    });
    p.events.forEach((e) => (e.options = [[{ type: 'addDoom', n: 1 }], [{ type: 'lose', res: 'res_sanity', amount: 1, target: 'all' }]]));
  }, { characters: [null, null] });
  let s = s0;
  for (let i = 0; i < 4000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
  assert.ok(s.result);
});
