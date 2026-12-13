// Abgleich mit dem Regelheft (0.12.1): Erwachen zu Mitternacht, Wahl des gesperrten Würfels, ignoresLock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects } from '../engine/game.js';
import { fixturePack } from './helpers.mjs';

async function game(mutate) {
  const pack = await fixturePack();
  pack.events = structuredClone(pack.events);
  pack.characters = structuredClone(pack.characters);
  if (mutate) mutate(pack);
  const s = createGame(pack, { seed: 3, characters: [pack.characters[0].id] });
  return { pack, s, ix: indexPack(pack) };
}

test('Erwacht der Erzfeind durch das neue Ereignis zu Mitternacht, greift er sofort an', async () => {
  const { pack, s: s0 } = await game((p) => (p.events[0].immediate = [{ type: 'addDoom', n: 1 }]));
  let s = s0;
  s.decks.event = [pack.events[0].id, ...s.decks.event.filter((i) => i !== pack.events[0].id)];
  s.doom = s.boss.doomMax - 1;
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.boss.awake, true);
  const keys = s.log.map((e) => e.key);
  assert.ok(keys.indexOf('bossAttack') > keys.indexOf('awakened'), keys.join(','));
  assert.equal(keys.filter((k) => k === 'bossAttack').length, 1);
});

test('Erwacht der Erzfeind durch einen Mitternachtseffekt, greift er sofort an und es kommt kein Ereignis', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  const ev = pack.events.find((e) => e.id === s.event.id);
  ev.nextMidnight = [{ type: 'addDoom', n: 1 }];
  s.doom = s.boss.doomMax - 1;
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.boss.awake, true);
  assert.equal(s.event, null);
  assert.equal(s.log.filter((e) => e.key === 'bossAttack').length, 1);
});

test('Erwachen vor der Uhrphase und Mitternacht im selben Zug: genau ein Angriff', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  applyEffects(s, ix, [{ type: 'addDoom', n: s.boss.doomMax }], { pid: s.players[0].id });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.boss.awake, true);
  assert.equal(s.log.filter((e) => e.key === 'bossAttack').length, 1);
});

test('Sperre nimmt zuerst einen im Versuch verbrauchten Würfel, nicht einen aus dem Wurf', async () => {
  const { pack, s: s0, ix } = await game((p) => {
    p.monsters = structuredClone(p.monsters);
    for (const m of p.monsters) m.lock = 'die_base';
  });
  const s = apply(s0, pack, { type: 'move', to: s0.board[0].uid });
  const std = s.turn.attempt.dice.filter((d) => d.die === 'die_base');
  const before = new Set(Object.keys(s.locks));
  std[3].st = 'gone';
  applyEffects(s, ix, [{ type: 'spawnMonster' }], { pid: 'p1' });
  const locked = Object.keys(s.locks).filter((k) => !before.has(k));
  assert.deepEqual(locked, [std[3].inst]);
  assert.equal(s.turn.attempt.dice.filter((d) => d.st === 'pool').length, std.length - 1);
});

test('ignoresLock: Fähigkeit darf einen gesperrten Zusatzwürfel nutzen, sonst nicht', async () => {
  const bonus = (p) => Object.keys(p.dice.dice).find((d) => p.dice.dice[d].role === 'bonus');
  for (const flag of [false, true]) {
    const { pack, s: s0 } = await game((p) => {
      p.characters[0].ability = { type: 'extraDie', name: 'X', text: 'X', die: bonus(p), ignoresLock: flag };
    });
    const die = bonus(pack);
    const inst = s0.diceSet.find((d) => d.die === die).inst;
    let s = apply(s0, pack, { type: 'move', to: s0.board[0].uid });
    s.locks[inst] = ['test'];
    let ok = true;
    try {
      s = apply(s, pack, { type: 'useAbility' });
    } catch {
      ok = false;
    }
    assert.equal(ok, flag);
  }
});

test('Geht die aktive Figur verloren, fallen in diesem Zug besiegte Monster nicht der Ersatzfigur zu', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  applyEffects(s, ix, [{ type: 'spawnMonster' }], { pid: 'p1' });
  const slot = s.board.find((x) => x && x.monsters.length);
  const m = slot.monsters[0];
  s = apply(s, pack, { type: 'move', to: slot.uid });
  s.board.find((x) => x && x.uid === slot.uid).monsters[0].defeated = true;
  s.turn.defeated.push(m.uid);
  const pool = s.monsterPool.length;
  s.players[0].health = 0; // z. B. durch Terror mitten im Versuch
  s = apply(s, pack, { type: 'roll' });
  assert.ok(s.log.some((e) => e.key === 'devoured'));
  assert.equal(s.players[0].trophies.filter((t) => t.kind === 'monster').length, 0);
  assert.equal(s.monsterPool.length, pool + 1);
  assert.ok(!s.board.some((x) => x && x.monsters.some((y) => y.uid === m.uid)));
});

// ---------------------------------------------------------------- 0.13.0: Helfen und Verlust nach Wahl

test('chooseLoss: Verlust nach Wahl wird vorläufig vom höheren Wert abgezogen und lässt sich umlegen', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.options.chooseLoss = true;
  const p = s.players[0];
  p.health = 5; p.maxHealth = 5; p.sanity = 3; p.maxSanity = 4;
  applyEffects(s, ix, [{ type: 'lose', res: 'choice', amount: 2 }], { pid: p.id });
  assert.equal(p.health, 3);
  assert.throws(() => apply(s, pack, { type: 'move', to: 'base' }), /pendingChoice/);
  s = apply(s, pack, { type: 'choose', res: 'res_sanity' });
  assert.equal(s.players[0].health, 5);
  assert.equal(s.players[0].sanity, 1);
});

test('chooseLoss: Maximum nach Wahl senken lässt sich umlegen', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.options.chooseLoss = true;
  const p = s.players[0];
  p.health = 5; p.maxHealth = 5; p.sanity = 3; p.maxSanity = 4;
  applyEffects(s, ix, [{ type: 'loseMax', res: 'choice', amount: 1 }], { pid: p.id });
  assert.deepEqual([p.health, p.maxHealth], [4, 4]);
  s = apply(s, pack, { type: 'choose', res: 'res_sanity' });
  const q = s.players[0];
  assert.deepEqual([q.health, q.maxHealth, q.sanity, q.maxSanity], [5, 5, 3, 3]);
});

test('chooseLoss: keine Frage, wenn beide Werte ohnehin auf 0 fallen, und ohne Option', async () => {
  const { s, ix } = await game();
  const p = s.players[0];
  applyEffects(s, ix, [{ type: 'lose', res: 'choice', amount: 1 }], { pid: p.id });
  assert.equal(s.pending.length, 0);
  s.options.chooseLoss = true;
  p.health = 1; p.sanity = 1;
  applyEffects(s, ix, [{ type: 'lose', res: 'choice', amount: 1 }], { pid: p.id });
  assert.equal(s.pending.length, 0);
});

test('Helfen: Strafe nur, wenn der Würfel der Helferin nicht zum Lösen kam', async () => {
  const pack = await fixturePack();
  const ids = [pack.characters[0].id, pack.characters[1].id];
  for (const used of [false, true]) {
    let s = createGame(pack, { seed: 5, characters: ids });
    const me = s.players[s.turn.index];
    const helper = s.players.find((p) => p !== me);
    const slot = s.board[0];
    helper.location = slot.uid;
    s = apply(s, pack, { type: 'move', to: slot.uid });
    const at = s.turn.attempt;
    const die = at.dice[0];
    die.st = 'kept';
    at.kept.push({ inst: die.inst, die: die.die, face: { sym: 'sym_a', value: 1 }, pid: helper.id, by: 'assist' });
    at.assisters.push(helper.id);
    s.turn.assisters.push(helper.id);
    if (used) at.assistDone = [helper.id];
    const before = s.players.find((p) => p.id === helper.id);
    const sum = before.health + before.sanity;
    s = apply(s, pack, { type: 'giveUp' });
    const h = s.players.find((p) => p.id === helper.id);
    assert.equal(h.health + h.sanity, used ? sum : sum - 1, `used=${used}`);
  }
});
