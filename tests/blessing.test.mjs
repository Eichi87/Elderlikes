// Segen und Fluch (ab 0.17.0, RULES.md §25).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, pendingChoice } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game() {
  const pack = await fixturePack();
  const s = createGame(pack, { seed: 11, characters: [null] });
  return { pack, s, ix: indexPack(pack) };
}
const me = (s) => s.players[s.turn.index];

test('Segen: Segenswürfel zu Beginn jedes Abenteuers, verfällt beim Scheitern', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  applyEffects(s, ix, [{ type: 'bless' }], { pid: me(s).id });
  assert.equal(me(s).blessed, true);
  const slot = s.board.find(Boolean);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  assert.ok(s.turn.attempt.dice.some((d) => d.die === 'die_segen'));
  s = apply(s, pack, { type: 'giveUp' });
  assert.ok(!s.players[0].blessed);
});

test('Zweiter Segen: Wahl aus Hinweis oder Karte', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  applyEffects(s, ix, [{ type: 'bless' }, { type: 'bless' }], { pid: me(s).id });
  const c = pendingChoice(s, pack);
  assert.equal(c.type, 'pick');
  assert.ok(c.options.length >= 2);
});

test('Segen hebt Fluch auf und umgekehrt; zweiter Fluch kostet die Figur', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const p = me(s);
  applyEffects(s, ix, [{ type: 'curse' }], { pid: p.id });
  assert.equal(p.cursed, true);
  applyEffects(s, ix, [{ type: 'bless' }], { pid: p.id });
  assert.ok(!p.cursed);
  assert.ok(!p.blessed);
  applyEffects(s, ix, [{ type: 'bless' }, { type: 'curse' }], { pid: p.id });
  assert.ok(!p.blessed);
  assert.ok(!p.cursed);
  applyEffects(s, ix, [{ type: 'curse' }, { type: 'curse' }], { pid: p.id });
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.log.some((e) => e.key === 'curseDevours'));
  assert.ok(s.log.some((e) => e.key === 'devoured'));
});

test('Fluchwürfel: gleiches Ergebnis wie ein anderer Würfel → beide weg; sonst unberührt', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  applyEffects(s, ix, [{ type: 'curse' }], { pid: me(s).id });
  const slot = s.board.find(Boolean);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  assert.ok(s.turn.attempt.curse);
  let matched = false;
  for (let i = 0; i < 30 && s.turn.attempt && !s.turn.attempt.done; i++) {
    const before = s.turn.attempt.dice.filter((d) => d.st === 'pool').length;
    s = apply(s, pack, { type: 'roll' });
    if (s.log.some((e) => e.key === 'curseMatched')) {
      matched = true;
      if (s.turn.attempt && !s.turn.attempt.done) {
        assert.equal(s.turn.attempt.curse, null);
        assert.equal(s.turn.attempt.dice.filter((d) => d.st === 'pool').length, before - 1);
      }
      break;
    }
    const pool = s.turn.attempt.dice.filter((d) => d.st === 'pool');
    s = apply(s, pack, { type: 'fail', discard: pool[0].inst });
    if (!s.turn.attempt) break;
  }
  assert.ok(matched, 'Bei 6 Würfeln mit 6 Seiten trifft der Fluch fast sicher');
});

test('Fluch verfällt beim Bestehen eines Abenteuers und beim Erwachen', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const p = me(s);
  applyEffects(s, ix, [{ type: 'curse' }], { pid: p.id });
  s.doom = s.boss.doomMax - 1;
  applyEffects(s, ix, [{ type: 'addDoom', n: 1 }], { pid: p.id });
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.boss.awake || s.result);
  assert.ok(!s.players[0].cursed);
});

test('Fluch als Aufgabenkosten', async () => {
  const pack = await fixturePack();
  pack.adventures = pack.adventures.map((a) => ({ ...a, tasks: [{ conds: [{ sym: 'sym_a', n: 1 }, { cost: 'curse' }] }] }));
  let s = createGame(pack, { seed: 4, characters: [null] });
  const slot = s.board.find(Boolean);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  for (let i = 0; i < 20 && s.turn.attempt && !s.turn.attempt.done; i++) {
    s = apply(s, pack, { type: 'roll' });
    const d = s.turn.attempt.dice.find((x) => x.st === 'pool' && x.face && x.face.sym === 'sym_a');
    if (d) {
      s = apply(s, pack, { type: 'solve', task: 't0', dice: [d.inst] });
      break;
    }
    s = apply(s, pack, { type: 'fail', discard: s.turn.attempt.dice.find((x) => x.st === 'pool').inst });
  }
  assert.ok(s.log.some((e) => e.key === 'cursed'));
});

test('KI spielt Partien mit Segen und Fluch (Expertenereignisse, Format)', async () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { expertEvents: true, ...setup('belagerung') } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
