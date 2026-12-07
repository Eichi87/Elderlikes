// Statistik über Partien (ui/stats.js ist DOM-frei und lässt sich mit einem Ersatz-Speicher testen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction } from '../engine/index.js';
import { loadHistory, recordGame, clearHistory, gameRecord, summarize } from '../ui/stats.js';
import { loadBuiltin } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function play(seed) {
  let s = createGame(pack, { seed, characters: [null, null] });
  for (let i = 0; i < 6000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
  return s;
}

test('Statistik: jede Partie wird genau einmal gezählt und ausgewertet', () => {
  const st = memoryStorage();
  const games = [1, 2, 3, 4, 5, 6].map(play);
  for (const g of games) assert.ok(recordGame(gameRecord(g, pack), st));
  assert.equal(recordGame(gameRecord(games[0], pack), st), false, 'doppelt wird ignoriert');
  const list = loadHistory(st);
  assert.equal(list.length, 6);
  const sum = summarize(list);
  const wins = games.filter((g) => g.result === 'won').length;
  assert.equal(sum.games, 6);
  assert.equal(sum.wins, wins);
  assert.equal(sum.losses, 6 - wins);
  assert.equal(sum.rate, Math.round((wins / 6) * 100));
  assert.equal(sum.byBoss.reduce((a, g) => a + g.games, 0), 6);
  assert.equal(sum.byCharacter.reduce((a, g) => a + g.games, 0), 12);
  assert.equal(sum.recent.length, 6);
  assert.equal(sum.adventures, games.reduce((a, g) => a + (g.stats.adventureWon || 0), 0));
  if (wins) assert.equal(sum.fastestWin.rounds, Math.min(...games.filter((g) => g.result === 'won').map((g) => g.round)));
  clearHistory(st);
  assert.equal(loadHistory(st).length, 0);
});

test('Statistik: Serien', () => {
  const r = (result) => ({ result, rounds: 5, players: [], packId: 'x', bossId: 'b' });
  const sum = summarize([r('won'), r('won'), r('won'), r('lost'), r('won')]);
  assert.equal(sum.streak, 1);
  assert.equal(sum.bestStreak, 3);
  assert.equal(summarize([]).rate, 0);
});

test('Zurückgenommene Schritte werden gezählt', () => {
  const a = play(11);
  const b = play(12);
  a.stats = { ...a.stats, undos: 2 };
  b.stats = { ...b.stats, undos: 1 };
  assert.equal(summarize([gameRecord(a, pack), gameRecord(b, pack)]).undos, 3);
});
