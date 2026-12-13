// Sturmmarken, gemeinsamer Vorrat, Tagesleiste und Niederlage per Effekt (ab 0.20.0, RULES.md §28).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, pendingChoice } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game(format = 'schneesturm-sommer', seed = 3, options = {}) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed, characters: [null], options: { ...setup(format), ...options } });
  return { pack, s, ix: indexPack(pack) };
}

const onBoard = (s) => s.board.reduce((n, sl) => n + ((sl && sl.storms) || []).length, 0);

test('Aufbau: Sturmvorrat, Vorrat 5, zwei Sturmmarken liegen aus', async () => {
  const { s, ix } = await game();
  const total = Object.values(ix.storms).reduce((n, st) => n + (st.count || 1), 0);
  assert.equal(onBoard(s), 2);
  assert.equal(s.stormPool.length + onBoard(s), total);
  assert.equal(s.supply, 5);
  assert.equal(s.tracks['tage-sommer'], 1);
});

test('Ohne Format: keine Stürme, kein Vorrat, Effekte wirkungslos', async () => {
  const { s, ix } = await game(null);
  const hp = s.players[0].health;
  applyEffects(s, ix, [{ type: 'placeStorms', n: 3 }, { type: 'gainSupply', n: 2 }, { type: 'loseSupply', n: 1 }], { pid: 'p1' });
  assert.equal(onBoard(s), 0);
  assert.equal(s.supply, undefined);
  assert.equal(s.players[0].health, hp);
});

test('Höchstens 4 je Abenteuer, nicht auf Portal- und Spezialabenteuer, gleichmäßig verteilt', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'openPortal' }], { pid: 'p1' });
  applyEffects(s, ix, [{ type: 'placeStorms', n: 30 }], { pid: 'p1' });
  for (const sl of s.board.filter(Boolean)) {
    if (sl.portal || sl.special) assert.equal((sl.storms || []).length, 0);
    else assert.ok(sl.storms.length <= 4);
  }
  const counts = s.board.slice(0, 6).map((sl) => sl.storms.length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1 || Math.min(...counts) === 4 || s.stormPool.length === 0);
});

test('Vorrat leer: keine weiteren Marken, kein Fehler', async () => {
  const { s, ix } = await game();
  s.stormPool = [];
  applyEffects(s, ix, [{ type: 'placeStorms', n: 3 }], { pid: 'p1' });
  assert.equal(onBoard(s), 2);
});

test('Wer ein Abenteuer beginnt, deckt die Sturmmarken dort auf; sie gehen zurück in den Vorrat', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const slot = s.board.slice(0, 6).find((x) => !x.hidden);
  slot.storms = ['eiswind', 'ruhe'];
  const pool = s.stormPool.length;
  const hp = s.players[0].health;
  s = apply(s, pack, { type: 'move', to: slot.uid });
  const after = s.board.find((x) => x && x.uid === slot.uid);
  assert.equal(after.storms.length, 0);
  assert.equal(s.stormPool.length, pool + 2);
  assert.equal(s.log.filter((e) => ['storm', 'stormCalm'].includes(e.key)).length, 2);
  assert.ok(s.players[0].health < hp || s.players[0].health === s.players[0].maxHealth);
  assert.ok(ix.storms.eiswind);
});

test('In der eigenen Abenteuerphase nicht aufs eigene Abenteuer, außer alle anderen sind voll', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const slot = s.board.slice(0, 6).find((x) => !x.hidden && !(x.storms || []).length);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  applyEffects(s, ix, [{ type: 'placeStorms', n: 5 }], { pid: s.players[0].id });
  assert.equal((s.board.find((x) => x && x.uid === slot.uid).storms || []).length, 0);
  assert.ok(s.log.some((e) => e.key === "stormsPlaced" && e.n === 5));
});

test('Vorrat: gewinnen, verlieren, fehlender Vorrat kostet Leben', async () => {
  const { s, ix } = await game();
  const p = s.players[0];
  applyEffects(s, ix, [{ type: 'gainSupply', n: 2 }], { pid: p.id });
  assert.equal(s.supply, 7);
  s.supply = 1;
  const hp = p.health;
  applyEffects(s, ix, [{ type: 'loseSupply', n: 3 }], { pid: p.id });
  assert.equal(s.supply, 0);
  assert.equal(p.health, hp - 2);
});

test('Mitternacht: Tag rückt zuerst vor und bringt Sturm; volle Abenteuer kosten Verhängnis; ohne Vorrat 1 Leben', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  for (const sl of s.board.slice(0, 6)) sl.storms = sl.storms || [];
  const full = s.board.slice(0, 6)[0];
  full.storms = s.stormPool.splice(0, 4);
  s.supply = 0;
  s.clock = 3;
  const doom = s.doom;
  s = apply(s, pack, { type: 'move', to: 'base' });
  const hp = s.players[0].health;
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.tracks['tage-sommer'], 2);
  const i = s.log.findIndex((e) => e.key === 'trackMoved');
  const j = s.log.findIndex((e) => e.key === 'stormDoom');
  assert.ok(i >= 0 && j > i, 'Tagesleiste vor Sturm-Verhängnis');
  assert.ok(s.doom >= doom + 1);
  assert.ok(s.log.some((e) => e.key === 'stormsPlaced' && e.n >= 1));
  assert.ok(s.players[0].health <= hp);
});

test('Sommer: Ende der Leiste → +2 Verhängnis und zurück auf Tag 7', async () => {
  const { s, ix } = await game();
  s.tracks['tage-sommer'] = 7;
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'tage-sommer' }], { pid: 'p1' });
  assert.equal(s.tracks['tage-sommer'], 7);
  assert.ok(s.doom >= doom + 2 || s.boss.awake);
});

test('Winter: Ende der Leiste → Niederlage', async () => {
  const { s, ix } = await game('schneesturm-winter');
  s.tracks['tage-winter'] = 7;
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'tage-winter' }], { pid: 'p1' });
  assert.equal(s.result, 'lost');
});

test('Ersetztes Abenteuer gibt seine Sturmmarken zurück', async () => {
  const { s, ix } = await game();
  const total = s.stormPool.length + onBoard(s);
  applyEffects(s, ix, [{ type: 'placeStorms', n: 6 }], { pid: 'p1' });
  applyEffects(s, ix, [{ type: 'discardAdventure' }], { pid: 'p1' });
  assert.equal(s.stormPool.length + onBoard(s), total);
  applyEffects(s, ix, [{ type: 'removeStorms', n: 5 }], { pid: 'p1' });
  assert.equal(s.stormPool.length + onBoard(s), total);
});

test('KI spielt ganze Partien im Sturmformat (Sommer und Winter)', async () => {
  for (const format of ['schneesturm-sommer', 'schneesturm-winter']) {
    for (const seed of [1, 2, 3, 4]) {
      const pack = await fixturePack();
      let s = createGame(pack, { seed, characters: [null, null], options: { ...setup(format) } });
      for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
      assert.ok(s.result, `${format} Seed ${seed}: Partie endet`);
    }
  }
});

test('Option „Sturmmarken selbst verteilen“: jede Marke einzeln legen, Vorschlag = wenigste Marken', async () => {
  const { pack, s: s0 } = await game('schneesturm-sommer', 3, { placeStorms: true });
  let s = s0;
  // Schon beim Aufbau entscheiden die Spieler, wohin die zwei Marken kommen.
  let c = pendingChoice(s, pack);
  assert.equal(c.type, 'placeStorm');
  assert.throws(() => apply(s, pack, { type: 'move', to: 'base' }), /pending|choice|Entscheidung/i);
  const total = onBoard(s);
  const target = c.options.find((uid) => uid !== c.current);
  s = apply(s, pack, { type: 'choose', slot: target });
  assert.equal(onBoard(s), total, 'Marke wird nur verschoben');
  assert.ok((s.board.find((x) => x && x.uid === target).storms || []).length >= 1);
  while ((c = pendingChoice(s, pack))) s = apply(s, pack, { type: 'choose', slot: c.current });
  // Später gelegte Marken: Portal/Spezial/volle Abenteuer nie, Ziel muss erlaubt sein.
  const ix = indexPack(pack);
  applyEffects(s, ix, [{ type: 'placeStorms', n: 3 }], { pid: 'p1' });
  c = pendingChoice(s, pack);
  assert.ok(c && c.options.includes(c.current));
  for (const uid of c.options) {
    const sl = s.board.find((x) => x && x.uid === uid);
    assert.ok(!sl.portal && !sl.special);
  }
  assert.throws(() => apply(s, pack, { type: 'choose', slot: 'nirgends' }), /badTarget/);
});

test('Selbst verteilen: in der eigenen Abenteuerphase nicht aufs eigene Abenteuer', async () => {
  const { pack, s: s0, ix } = await game('schneesturm-sommer', 3, { placeStorms: true });
  let s = s0;
  let c;
  while ((c = pendingChoice(s, pack))) s = apply(s, pack, { type: 'choose', slot: c.current });
  const slot = s.board.slice(0, 6).find((x) => !x.hidden && !(x.storms || []).length);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  while ((c = pendingChoice(s, pack))) s = apply(s, pack, { type: 'choose', slot: c.current });
  applyEffects(s, ix, [{ type: 'placeStorms', n: 2 }], { pid: s.players[0].id });
  c = pendingChoice(s, pack);
  assert.ok(c && !c.options.includes(slot.uid));
});

test('KI spielt mit selbst verteilten Sturmmarken', async () => {
  for (const seed of [1, 2, 3]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('schneesturm-winter'), placeStorms: true } });
    for (let i = 0; i < 4000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
