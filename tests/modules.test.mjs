// Module aus Grave Consequences (ab 0.15.0): Phobien, Grabinschriften, epischer Endkampf (RULES.md §23).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack } from './helpers.mjs';

async function game(options = {}, mutate, chars = 1) {
  const pack = structuredClone(await fixturePack());
  if (mutate) mutate(pack);
  const s = createGame(pack, { seed: 5, characters: Array(chars).fill(null), options });
  return { pack, s, ix: indexPack(pack) };
}

test('Ohne Option: keine Modulstapel, Verstand 0 kostet die Figur wie bisher', async () => {
  const { pack, s: s0 } = await game();
  assert.equal(s0.decks.phobia, undefined);
  assert.equal(s0.decks.battle, undefined);
  let s = s0;
  s.players[0].sanity = 0;
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.log.some((e) => e.key === 'devoured'));
});

test('Phobie statt Verlust: Verstand voll, +1 Verhängnis, Karte bleibt bei der Figur', async () => {
  const { pack, s: s0 } = await game({ phobias: true });
  let s = s0;
  const p = s.players[0];
  const doom = s.doom;
  p.sanity = 0;
  s = apply(s, pack, { type: 'move', to: 'base' });
  const q = s.players[0];
  assert.ok(!s.log.some((e) => e.key === 'devoured'));
  assert.equal(q.phobias.length, 1);
  assert.equal(q.sanity, q.maxSanity);
  assert.ok(s.doom >= doom + 1);
  assert.ok(s.log.some((e) => e.key === 'phobiaDrawn'));
});

test('Die vierte Phobie gibt es nicht: Die Figur geht verloren, Phobien zurück in den Stapel', async () => {
  const { pack, s: s0 } = await game({ phobias: true });
  let s = s0;
  const ids = [...s.decks.phobia];
  s.players[0].phobias = ids.slice(0, 3);
  s.decks.phobia = ids.slice(3);
  s.players[0].sanity = 0;
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.log.some((e) => e.key === 'devoured'));
  assert.equal(s.decks.phobia.length, ids.length);
});

test('Ausdauer 0 bleibt tödlich, auch mit Phobien', async () => {
  const { pack, s: s0 } = await game({ phobias: true });
  let s = s0;
  s.players[0].health = 0;
  s.players[0].sanity = 0;
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.log.some((e) => e.key === 'devoured'));
  assert.ok(!s.log.some((e) => e.key === 'phobiaDrawn'));
});

test('Nach dem Erwachen keine Phobien mehr', async () => {
  const { pack, s: s0, ix } = await game({ phobias: true });
  let s = s0;
  s.doom = s.boss.doomMax - 1;
  applyEffects(s, ix, [{ type: 'addDoom', n: 1 }], { pid: 'p1' });
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.boss.awake || s.result);
  if (s.result) return;
  s.players[0].sanity = 0;
  s = apply(s, pack, { type: 'roll' });
  assert.ok(!s.log.some((e) => e.key === 'phobiaDrawn'));
});

test('Phobie: Auslöser und Regeln wirken nur für ihre Figur', async () => {
  const { pack, s: s0 } = await game({ phobias: true }, null, 2);
  let s = s0;
  const me = s.players[s.turn.index];
  me.phobias = ['verfolgungswahn', 'zittrige-haende'];
  const san = me.sanity;
  const target = s.board.find((x) => x && x.uid !== me.location);
  s = apply(s, pack, { type: 'move', to: target.uid });
  const after = s.players.find((x) => x.id === me.id);
  assert.ok(s.log.some((e) => e.key === 'phobiaTrigger' && e.phobia === 'verfolgungswahn'));
  assert.ok(after.sanity <= san - 1);
  s = apply(s, pack, { type: 'roll' });
  if (!s.turn.attempt || s.turn.attempt.done) return;
  assert.throws(() => apply(s, pack, { type: 'focus', die: s.turn.attempt.dice[0].inst }));
});

test('Grabinschrift: wird beim Verlust einer Figur gezogen und abgehandelt', async () => {
  const { pack, s: s0 } = await game({ epitaphs: true });
  let s = s0;
  s.decks.epitaph = ['letzte-worte', ...s.decks.epitaph.filter((x) => x !== 'letzte-worte')];
  s.players[0].health = 0;
  s = apply(s, pack, { type: 'move', to: 'base' });
  const e = s.log.find((x) => x.key === 'epitaph');
  assert.equal(e.epitaph, 'letzte-worte');
  assert.equal(s.graveyard.length, 1);
  assert.ok(s.players[0].clues >= 1);
});

function awakeGame(s, ix) {
  s.doom = s.boss.doomMax - 1;
  applyEffects(s, ix, [{ type: 'addDoom', n: 1 }], { pid: s.players[0].id });
}

test('Epischer Endkampf: Erzfeind zuerst greift beim Erwachen sofort an', async () => {
  const { pack, s: s0, ix } = await game({ epicBattle: true });
  let s = s0;
  s.decks.battle = ['schattenwelle', 'sturmangriff', 'letzte-bastion', 'atempause'];
  awakeGame(s, ix);
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.ok(s.boss.awake);
  assert.equal(s.battle, 'schattenwelle');
  assert.equal(s.log.filter((e) => e.key === 'bossAttack').length, 1);
});

test('Epischer Endkampf: Spieler zuerst, Angriff erst zu Mitternacht, dann nächste Karte', async () => {
  const { pack, s: s0, ix } = await game({ epicBattle: true });
  let s = s0;
  s.decks.battle = ['sturmangriff', 'atempause', 'letzte-bastion', 'schattenwelle'];
  awakeGame(s, ix);
  s = apply(s, pack, { type: 'move', to: 'base' });
  assert.equal(s.battle, 'sturmangriff');
  assert.equal(s.log.filter((e) => e.key === 'bossAttack').length, 0);
  // Bis Mitternacht spielen.
  for (let i = 0; i < 200 && !s.result && !s.log.some((e) => e.key === 'midnight' && s.boss.awake); i++) s = apply(s, pack, chooseAction(s, pack));
  if (s.result) return;
  assert.equal(s.log.filter((e) => e.key === 'bossAttack').length, 1);
  // Atempause ist ein Kampfereignis: wirkt und die nächste Karte gilt.
  assert.ok(s.log.some((e) => e.key === 'battleCard' && e.battle === 'atempause'));
  assert.equal(s.battle, 'letzte-bastion');
});

test('Epischer Endkampf: Zusatzeffekte zu Zugbeginn und beim Angriff', async () => {
  const { pack, s: s0, ix } = await game({ epicBattle: true });
  let s = s0;
  s.decks.battle = ['letzte-bastion', 'schattenwelle'];
  awakeGame(s, ix);
  s.players[0].health = 2;
  s = apply(s, pack, { type: 'move', to: 'base' });
  // Neuer Zug im Endkampf: +1 Lebenskraft aus „Letzte Bastion“.
  assert.ok(s.players[0].health >= 3 || s.result);
});

test('KI spielt ganze Partien mit allen Modulen', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { phobias: true, epitaphs: true, epicBattle: true } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
