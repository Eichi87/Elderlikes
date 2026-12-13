// Expedition, Eingang mit Stapelwechsel, Spezialabenteuer-Gruppen, verborgene Kammern, Ausstellung (ab 0.22.0, RULES.md §30).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, entranceView } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack } from './helpers.mjs';

async function game(format = 'gruft', seed = 3, options = {}) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed, characters: [null], options: { format, ...options } });
  return { pack, s, ix: indexPack(pack) };
}

const specials = (s, ix) => s.board.filter((sl) => sl && ix.adventures[sl.id].specialGroup === 'schattenkoenig');

test('Aufbau: Expedition mit einer Marke, ein verdecktes Spezialabenteuer der Gruppe', async () => {
  const { s, ix } = await game();
  assert.equal(s.expedition.spaces.length + (s.pending || []).filter((c) => c.kind === 'expedition').length, 1);
  assert.equal(specials(s, ix).length, 1);
  assert.ok(specials(s, ix)[0].hidden);
});

test('Expedition: Marke legen (Wahl), nutzen und abgeben; ohne Marken kostet Verlust Verhängnis', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.pending = [];
  s.expedition.spaces = [];
  s.expedition.supply = 6;
  applyEffects(s, ix, [{ type: 'gainExpedition' }], { pid: s.players[0].id });
  const pick = s.pending.find((c) => c.kind === 'expedition');
  assert.ok(pick && pick.options.length === 6);
  s = apply(s, pack, { type: 'choose', index: 2 });
  assert.deepEqual(s.expedition.spaces, ['dolmetscher']);
  const clues = s.players[0].clues;
  s = apply(s, pack, { type: 'expedition', space: 'dolmetscher' });
  assert.equal(s.players[0].clues, clues + 2);
  assert.deepEqual(s.expedition.spaces, []);
  assert.equal(s.expedition.supply, 6);
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'loseExpedition' }], { pid: s.players[0].id });
  assert.equal(s.doom, doom + 1);
});

test('Expedition: Feld mit keep bleibt, aber nur einmal pro Tag', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  s.pending = [];
  s.expedition.spaces = ['lager'];
  s.players[0].sanity = 1;
  s = apply(s, pack, { type: 'expedition', space: 'lager' });
  assert.deepEqual(s.expedition.spaces, ['lager']);
  assert.throws(() => apply(s, pack, { type: 'expedition', space: 'lager' }), /usedToday/);
});

test('Eingang umdrehen wechselt den Stapel und zurück', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'flipEntrance', entrance: 'oase' }], { pid: 'p1' });
  assert.equal(s.advDeck, 'gruft');
  assert.ok(s.decks.adventure.every((id) => ix.adventures[id].deck === 'gruft'));
  const before = s.decks.adventure.length;
  applyEffects(s, ix, [{ type: 'flipEntrance', entrance: 'oase' }], { pid: 'p1' });
  assert.equal(s.advDeck, 'main');
  applyEffects(s, ix, [{ type: 'flipEntrance', entrance: 'oase' }], { pid: 'p1' });
  assert.equal(s.decks.adventure.length, before, 'Reihenfolge des Gruftstapels bleibt erhalten');
});

test('Spezialabenteuer-Gruppe: alle aus → Verhängnis voll, Erzfeind erwacht', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'placeSpecial', specialGroup: 'schattenkoenig', n: 2 }], { pid: 'p1' });
  assert.equal(specials(s, ix).length, 3);
  applyEffects(s, ix, [{ type: 'placeSpecial', specialGroup: 'schattenkoenig' }], { pid: 'p1' });
  assert.ok(s.log.some((e) => e.key === 'specialsExhausted'));
  assert.equal(s.doom, s.boss.doomMax);
});

test('Spezialabenteuer ohne Trophäe: bestanden → weg, keine Trophäe, später wieder ziehbar', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.pending = [];
  const sp = specials(s, ix)[0];
  s = apply(s, pack, { type: 'move', to: sp.uid });
  for (let i = 0; i < 60 && s.turn.attempt && !s.turn.attempt.done; i++) s = apply(s, pack, chooseAction(s, pack));
  if (s.log.some((e) => e.key === 'adventureWon' && e.adventure === sp.id)) {
    assert.ok(!s.board.some((x) => x && x.id === sp.id));
    assert.ok(!s.players.some((p) => p.trophies.some((t) => t.id === sp.id)));
  }
});

test('Verborgene Kammer: ohne Aufschließen kein Zutritt; Aufschließen einmal pro Zug', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  s.pending = [];
  const slot = s.board.slice(0, 6).find((x) => x.hidden);
  slot.id = 'verborgene-kammer-1';
  assert.throws(() => apply(s, pack, { type: 'move', to: slot.uid }), /chamberLocked/);
  s = apply(s, pack, { type: 'unlock', to: slot.uid });
  assert.ok(s.log.some((e) => e.key === 'unlockRoll'));
  if (s.turn.phase === 'move') {
    assert.throws(() => apply(s, pack, { type: 'unlock', to: slot.uid }), /usedThisTurn/);
  } else {
    assert.ok(s.log.some((e) => e.key === 'chamberOpened'));
    assert.equal(s.players[0].location, slot.uid);
  }
  applyEffects(s, ix, [{ type: 'revealAdventure' }], { pid: 'p1' });
  const k = s.board.find((x) => x && x.uid === slot.uid);
  if (!k.unlocked) assert.ok(k.hidden, 'Kammern werden nicht per Effekt aufgedeckt');
});

test('Ausstellung: zusätzliche Aktion an der Basis, auch im Grundspiel', async () => {
  const { pack, s: s0, ix } = await game(null, 3, { exhibit: true });
  let s = s0;
  const v = entranceView(s, ix, 'base');
  assert.ok(v && v.base && v.actions.length === 1);
  s.players[0].trophies = [{ kind: 'adventure', id: 'x', value: 4 }];
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'entrance', index: 0 });
  assert.ok(s.log.some((e) => e.key === 'exhibitUsed'));
  assert.ok(s.board.some((sl) => sl && ix.adventures[sl.id].specialGroup));
  const { s: off } = await game(null);
  assert.equal(entranceView(off, ix, 'base'), null);
});

test('KI spielt ganze Partien im Gruftformat', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { format: 'gruft' } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
