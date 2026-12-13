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
