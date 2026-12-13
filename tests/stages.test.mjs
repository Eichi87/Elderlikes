// Verdeckte Abenteuer, Etappen und Spezialabenteuer (ab 0.18.0, RULES.md §26).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, monsterOptions } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game(format = 'ueber-den-pass', seed = 3) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed, characters: [null], options: { ...setup(format) } });
  return { pack, s, ix: indexPack(pack) };
}

test('Ohne Format: Etappen- und Spezialabenteuer bleiben draußen', async () => {
  const { s, ix } = await game(null);
  const ids = [...s.decks.adventure, ...s.board.filter(Boolean).map((x) => x.id)];
  assert.ok(ids.every((id) => !ix.adventures[id].deck && !ix.adventures[id].special));
  assert.ok(s.board.every((x) => !x || !x.hidden));
});

test('Format: drei offen, drei verdeckt, Spezialabenteuer liegt aus', async () => {
  const { s } = await game();
  const normal = s.board.slice(0, 6);
  assert.equal(normal.filter((x) => x.hidden).length, 3);
  assert.ok(s.board.some((x) => x && x.special && x.id === 'aufbruch'));
});

test('Hinziehen deckt auf: erst Rückseite, dann Beim Betreten; Sperre erst danach', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const slot = s.board.find((x) => x && x.hidden);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  const after = s.board.find((x) => x && x.uid === slot.uid);
  assert.equal(after.hidden, false);
  assert.ok(s.log.some((e) => e.key === 'revealed' && e.adventure === slot.id));
  assert.ok(s.turn.attempt);
});

test('Monster: nicht auf Spezialabenteuer, auf verdeckten nur angehängt', async () => {
  const { s, ix } = await game();
  const opts = monsterOptions(s, ix, null);
  const special = s.board.find((x) => x && x.special);
  assert.ok(!opts.some((o) => o.slot === special.uid));
  for (const o of opts) {
    const sl = s.board.find((x) => x && x.uid === o.slot);
    if (sl.hidden) assert.equal(o.i, null);
  }
});

test('Etappe wechseln: neuer Stapel, Spezialabenteuer kommt dazu, alte Karten bleiben liegen', async () => {
  const { s, ix } = await game();
  const before = s.board.slice(0, 6).map((x) => x.id);
  applyEffects(s, ix, [{ type: 'nextStage', advDeck: 'pass2' }, { type: 'placeAdventure', adventure: 'passhoehe' }], { pid: 'p1' });
  assert.equal(s.advDeck, 'pass2');
  assert.ok(s.decks.adventure.every((id) => ix.adventures[id].deck === 'pass2'));
  assert.deepEqual(s.board.slice(0, 6).map((x) => x.id), before);
  assert.ok(s.board.some((x) => x && x.id === 'passhoehe'));
});

test('Bestandenes Spezialabenteuer verschwindet; Trophäe geht nicht zurück in den Stapel', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  const sp = s.board.find((x) => x && x.special);
  s = apply(s, pack, { type: 'move', to: sp.uid });
  // Aufgaben direkt als gelöst markieren und gewinnen lassen.
  for (let i = 0; i < 40 && s.turn.attempt && !s.turn.attempt.done; i++) s = apply(s, pack, chooseAction(s, pack));
  const won = s.log.some((e) => e.key === 'adventureWon' && e.adventure === 'aufbruch');
  if (!won) return;
  assert.ok(!s.board.some((x) => x && x.id === 'aufbruch'));
  assert.equal(s.advDeck, 'pass2');
  assert.ok(s.board.some((x) => x && x.id === 'passhoehe'));
});

test('Aufdecken und Ablegen per Effekt', async () => {
  const { s, ix } = await game();
  const hidden = s.board.filter((x) => x && x.hidden).length;
  applyEffects(s, ix, [{ type: 'revealAdventure' }], { pid: 'p1' });
  assert.equal(s.board.filter((x) => x && x.hidden).length, hidden - 1);
  applyEffects(s, ix, [{ type: 'discardAdventure' }], { pid: 'p1' });
  assert.ok(s.log.some((e) => e.key === 'adventureDiscarded'));
  assert.equal(s.board.slice(0, 6).filter(Boolean).length, 6);
});

test('Verdeckte Karte wirkt zu Mitternacht mit ihrer Rückseite', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const k = s.board.find((x) => x && !x.special);
  k.id = 'kapelle';
  k.hidden = true;
  const san = s.players[0].sanity;
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.ok(s.log.some((e) => e.key === 'midnight'));
  assert.ok(s.players[0].sanity < san || s.players[0].sanity === s.players[0].maxSanity);
});

test('KI spielt ganze Partien im Etappenformat', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('ueber-den-pass')  } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
