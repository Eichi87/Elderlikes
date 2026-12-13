import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction } from '../engine/index.js';
import { sectionize, rowsOf, splitAtClock, newsKind, turnsOf } from '../ui/news.js';
import { cuesForEntries } from '../ui/fx.js';
import { loadBuiltin } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');
const E = (key, extra = {}) => ({ key, ...extra });

test('Meldungen: Ursache und Folgen werden zu Abschnitten, Ressourcen je Figur zusammengefasst', () => {
  const secs = sectionize([
    E('adventureWon', { pid: 'p1', adventure: 'x' }),
    E('gain', { pid: 'p1', res: 'res_clue', amount: 2 }),
    E('gain', { pid: 'p1', res: 'res_sanity', amount: 1 }),
    E('keyGained', { keys: 2 }),
    E('midnight'),
    E('lose', { pid: 'p1', res: 'res_sanity', amount: 1 }),
    E('lose', { pid: 'p2', res: 'res_sanity', amount: 1 }),
    E('event', { event: 'e' }),
    E('doom', { doom: 3 }),
    E('doom', { doom: 4 }),
  ]);
  assert.deepEqual(secs.map((x) => x.tone), ['good', 'midnight', 'event']);
  assert.deepEqual(secs[0].rows[0], { kind: 'player', pid: 'p1', fx: [{ type: 'gain', res: 'res_clue', amount: 2 }, { type: 'gain', res: 'res_sanity', amount: 1 }] });
  assert.equal(secs[0].rows[1].kind, 'board');
  assert.equal(secs[1].rows.length, 2, 'zwei Figuren, zwei Zeilen');
  // Zwei Schritte Verhängnis werden zu einer Marke +2 mit Endstand.
  assert.deepEqual(secs[2].rows[0].items, [{ fx: { type: 'addDoom', n: 2 }, track: 'doom', now: 4 }]);
  assert.equal(rowsOf([E('itemGained', { pid: 'p1', item: 'i' })])[0].kind, 'entry');
});

test('Meldungen: Zugende trennt Ergebnis von Mitternacht, Art der Meldung', () => {
  const entries = [E('taskSolved'), E('adventureWon'), E('gain'), E('clockTick', { pos: 0 }), E('midnight'), E('event'), E('roundStart', { round: 3 })];
  const sp = splitAtClock(entries);
  assert.deepEqual(sp.before.map((e) => e.key), ['taskSolved', 'adventureWon', 'gain']);
  assert.deepEqual(sp.after.map((e) => e.key), ['midnight', 'event']);
  assert.equal(sp.round, 3);
  assert.equal(newsKind(sp.before), 'outcome');
  assert.equal(newsKind(sp.after), 'big');
  assert.equal(newsKind([E('gain')]), 'small');
  assert.equal(newsKind([E('rolled'), E('taskSolved')]), null);
  assert.deepEqual(cuesForEntries(sp.before), ['success', 'gain']);
});

test('Verlauf: Einträge tragen Zug, Runde und Spieler und lassen sich nach Zügen gliedern', () => {
  let s = createGame(pack, { seed: 5, characters: [null, null] });
  for (let i = 0; i < 400 && !s.result && s.round < 4; i++) s = apply(s, pack, chooseAction(s, pack));
  const ticks = s.log.filter((e) => e.key === 'clockTick');
  assert.ok(ticks.length >= 4);
  for (const e of s.log.filter((x) => x.key !== 'setup')) assert.ok(Number.isInteger(e.t) && Number.isInteger(e.r) && typeof e.by === 'string', JSON.stringify(e));
  const turns = turnsOf(s.log);
  // Jeder Zug endet mit dem Uhrschritt; Mitternacht gehört noch zum Zug, in dem sie schlug.
  for (const tu of turns.slice(1, -1)) assert.ok(tu.entries.some((e) => e.key === 'clockTick'), JSON.stringify(tu.entries.map((e) => e.key)));
  assert.ok(turns.every((tu, i) => i === 0 || tu.t > turns[i - 1].t));
  assert.ok(!turns.flatMap((tu) => tu.entries).some((e) => e.key === 'rolled'), 'Würfe fehlen im Verlauf');
  // Alte Spielstände ohne Zugnummer: ein gemeinsamer Block.
  assert.equal(turnsOf([E('event'), E('doom')]).length, 1);
  assert.equal(turnsOf([E('event'), E('doom')])[0].t, null);
});
