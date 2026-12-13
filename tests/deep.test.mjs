// Omenleiste mit Rückseite, eigene Monstervorräte mit Lösegeld, Amulett-Fragmente, Aufträge (ab 0.21.0, RULES.md §29).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, trackDef } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game(format = 'flussfahrt', seed = 3) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed, characters: [null], options: { ...setup(format) } });
  return { pack, s, ix: indexPack(pack) };
}

const onBoard = (s, ix, pool) => s.board.filter(Boolean).reduce((n, sl) => n + sl.monsters.filter((m) => ix.monsters[m.id].pool === pool).length, 0);

test('Aufbau: eigener Vorrat getrennt, Aufträge nur im Format, ein Splitter', async () => {
  const { s, ix } = await game();
  assert.equal(s.pools.flussvolk.length, 5);
  assert.ok(s.monsterPool.every((id) => !ix.monsters[id].pool));
  assert.ok(s.monsterPool.includes('auftrag-faehrmann'));
  assert.equal(s.fragments.length, 1);
  assert.equal(s.fragPool.length, 2);
  assert.equal(s.amulet, false);
  const { s: base } = await game(null);
  assert.ok(!base.monsterPool.includes('auftrag-faehrmann'));
  assert.ok(base.monsterPool.every((id) => !ix.monsters[id].pool));
});

test('Omenleiste: am Ende schieben löst das Endfeld aus, am Anfang zurück das Anfangsfeld', async () => {
  const { s, ix } = await game();
  s.tracks['dunkles-wasser'] = 6;
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'dunkles-wasser' }], { pid: 'p1' });
  assert.equal(onBoard(s, ix, 'flussvolk'), 2);
  s.tracks['dunkles-wasser'] = 0;
  s.doom = 3;
  applyEffects(s, ix, [{ type: 'retreatTrack', track: 'dunkles-wasser' }], { pid: 'p1' });
  assert.equal(s.doom, 2);
});

test('Leiste umdrehen: andere Felder, Position bleibt', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'flipTrack', track: 'dunkles-wasser' }], { pid: 'p1' });
  assert.equal(trackDef(s, ix, 'dunkles-wasser').name, 'Dunkles Wasser (Tiefe)');
  assert.equal(s.tracks['dunkles-wasser'], 3);
  s.tracks['dunkles-wasser'] = 0;
  const n = s.fragments.length;
  applyEffects(s, ix, [{ type: 'retreatTrack', track: 'dunkles-wasser' }], { pid: 'p1' });
  assert.equal(s.fragments.length, n + 1);
});

test('Vier aus dem eigenen Vorrat: Eingang dreht sich einmal um', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'spawnMonster', pool: 'flussvolk', n: 3 }], { pid: 'p1' });
  assert.ok(!s.entrances[0].flipped);
  applyEffects(s, ix, [{ type: 'spawnMonster', pool: 'flussvolk' }], { pid: 'p1' });
  assert.ok(s.entrances[0].flipped);
  applyEffects(s, ix, [{ type: 'spawnMonster', pool: 'flussvolk' }], { pid: 'p1' });
  assert.ok(s.entrances[0].flipped, 'kein zweites Umdrehen');
  applyEffects(s, ix, [{ type: 'spawnMonster', pool: 'flussvolk' }], { pid: 'p1' });
  assert.ok(s.log.some((e) => e.key === 'monsterPoolEmpty'));
});

test('Besiegt: Lösegeld zahlen oder anderswo wieder auftauchen', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  applyEffects(s, ix, [{ type: 'spawnMonster', pool: 'flussvolk' }], { pid: 'p1' });
  const slot = s.board.find((sl) => sl && sl.monsters.length);
  const m = slot.monsters[0];
  s.turn.defeated.push(m.uid);
  m.defeated = true;
  // Zugende sammelt Besiegte ein (wie nach einem bestandenen Versuch).
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  const p = s.players[0];
  assert.ok(!p.trophies.some((t) => t.id === m.id), 'keine Trophäe');
  const pick = (s.pending || []).find((c) => c.type === 'pick' && c.kind === 'ransom');
  assert.ok(!ix.monsters[m.id].ransom || pick, 'Lösegeld wird angeboten');
  if (ix.monsters[m.id].ransom && pick) {
    s = apply(s, pack, { type: 'choose', index: pick.options.length - 1 });
    assert.ok(s.log.some((e) => e.key === 'monsterRespawns'));
    const again = s.board.find((sl) => sl && sl.monsters.some((x) => x.id === m.id));
    assert.ok(again && again.uid !== slot.uid);
  }
});

test('Amulett: fehlende Splitter sperren Würfel, gefundene geben sie frei', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'activateAmulet' }], { pid: 'p1' });
  const amuletLocks = () => Object.values(s.locks).flat().filter((x) => String(x).startsWith('amulet:')).length;
  assert.equal(amuletLocks(), 2);
  applyEffects(s, ix, [{ type: 'gainFragment' }], { pid: 'p1' });
  assert.equal(amuletLocks(), 1);
  applyEffects(s, ix, [{ type: 'loseFragment' }], { pid: 'p1' });
  assert.equal(amuletLocks(), 2);
});

test('Auftrag: wird nicht zur Trophäe, lässt sich gegen Trophäen erfüllen', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const p = s.players[0];
  p.contracts = [{ uid: 999, id: 'auftrag-taucher' }];
  p.trophies = [{ kind: 'adventure', id: 'x', value: 3 }];
  const n = s.fragments.length;
  s = apply(s, pack, { type: 'contract', uid: 999 });
  assert.equal(s.players[0].contracts.length, 0);
  assert.equal(s.players[0].trophies.length, 0);
  assert.equal(s.fragments.length, n + 1);
  assert.throws(() => apply(s, pack, { type: 'contract', uid: 999 }), /badTarget/);
  assert.ok(ix.monsters['auftrag-taucher'].contract);
});

test('Aufträge lassen sich nicht wegschicken', async () => {
  const { s, ix } = await game();
  const slot = s.board.find((sl) => sl && !sl.special);
  slot.monsters = [{ uid: 777, id: 'auftrag-faehrmann', slot: null, defeated: false }];
  for (const sl of s.board) if (sl && sl !== slot) sl.monsters = [];
  applyEffects(s, ix, [{ type: 'returnMonster' }], { pid: 'p1' });
  assert.equal(slot.monsters.length, 1);
});

test('Spezialabenteuer wechselt die Etappe: Amulett an, Leiste umgedreht', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, ix.adventures['ruf-des-flusses'].reward, { pid: 'p1' });
  assert.equal(s.advDeck, 'pass2');
  assert.ok(s.amulet);
  assert.ok(s.trackFlipped['dunkles-wasser']);
  assert.ok(s.board.some((sl) => sl && sl.id === 'versunkene-feste'));
});

test('KI spielt ganze Partien im Flussformat', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('flussfahrt')  } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
