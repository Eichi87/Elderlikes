// Expedition, Eingang mit Stapelwechsel, Spezialabenteuer-Gruppen, verborgene Kammern, Ausstellung (ab 0.22.0, RULES.md §30).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, entranceView } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game(format = 'gruft', seed = 3, options = {}) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed, characters: [null], options: { ...setup(format), ...options } });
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

async function chamberGame(options = {}) {
  const g = await game('gruft', 3, options);
  g.s.pending = [];
  const slot = g.s.board.slice(0, 6).find((x) => x.hidden);
  slot.id = 'verborgene-kammer-1';
  return { ...g, slot };
}
const goodFaces = [{ sym: 'sym_b' }, { sym: 'sym_c' }, { sym: 'sym_a', value: 2 }];

test('Verborgene Kammer: ohne Aufschließen kein Zutritt; eigener Wurf, gelingt → hinein', async () => {
  const { pack, s: s0, slot } = await chamberGame();
  let s = s0;
  assert.throws(() => apply(s, pack, { type: 'move', to: slot.uid }), /chamberLocked/);
  s = apply(s, pack, { type: 'unlock', to: slot.uid });
  const at = s.turn.attempt;
  assert.ok(at && at.unlock && s.turn.phase === 'action');
  assert.ok(at.dice.length && at.dice.length <= 6 && at.dice.every((d) => s.diceSet.find((x) => x.inst === d.inst).role === 'standard'));
  s = apply(s, pack, { type: 'roll' });
  s.turn.attempt.dice.slice(0, 3).forEach((d, k) => (d.face = goodFaces[k]));
  s = apply(s, pack, { type: 'solve', task: 'unlock', dice: s.turn.attempt.dice.slice(0, 3).map((d) => d.inst) });
  assert.ok(s.log.some((e) => e.key === 'unlockRoll' && e.ok));
  assert.ok(s.log.some((e) => e.key === 'chamberOpened'));
  assert.equal(s.players[0].location, slot.uid);
  assert.ok(s.turn.attempt && !s.turn.attempt.unlock, 'danach normaler Versuch in der Kammer');
});

test('Verborgene Kammer: nur ein Wurf, kein Weiterwürfeln; danach einmal pro Zug gesperrt', async () => {
  const { pack, s: s0, slot } = await chamberGame();
  let s = apply(s0, pack, { type: 'unlock', to: slot.uid });
  s = apply(s, pack, { type: 'roll' });
  s.turn.attempt.dice.forEach((d) => (d.face = { sym: 'sym_d' }));
  s = apply(s, pack, { type: 'fail', focus: s.turn.attempt.dice[0].inst });
  assert.equal(s.turn.phase, 'move');
  assert.equal(s.turn.attempt, null);
  assert.ok(s.log.some((e) => e.key === 'unlockRoll' && !e.ok));
  assert.ok(!s.log.some((e) => e.key === 'focused'), 'kein Fokus beim Kammerwurf');
  assert.throws(() => apply(s, pack, { type: 'unlock', to: slot.uid }), /usedThisTurn/);
  // Die Figur zieht danach normal woandershin.
  const other = s.board.slice(0, 6).find((x) => !x.hidden);
  s = apply(s, pack, { type: 'move', to: other.uid });
  assert.equal(s.players[0].location, other.uid);
});

test('Verborgene Kammer: Hinweise für Neuwürfe, Zusatzwürfel verbraucht, kein Segenswürfel', async () => {
  const { pack, s: s0, ix, slot } = await chamberGame();
  let s = s0;
  const p = s.players[0];
  p.clues = 2;
  p.blessed = true;
  s = apply(s, pack, { type: 'unlock', to: slot.uid });
  assert.ok(!s.turn.attempt.dice.some((d) => ix.dice[d.die].role === 'blessing'), 'kein Segenswürfel');
  const bonus = s.diceSet.find((d) => d.role === 'bonus');
  // Zusatzwürfel per Gegenstand bzw. direkt (wie addDie): danach für den Zug verbraucht.
  s.turn.attempt.dice.push({ inst: bonus.inst, die: bonus.die, face: null, st: 'pool' });
  s = apply(s, pack, { type: 'roll' });
  s = apply(s, pack, { type: 'reroll', all: true });
  assert.equal(s.players[0].clues, 1);
  s.turn.attempt.dice.forEach((d) => (d.face = { sym: 'sym_d' }));
  s = apply(s, pack, { type: 'giveUp' });
  assert.equal(s.turn.phase, 'move');
  assert.ok(s.turn.usedBonus.includes(bonus.inst), 'Zusatzwürfel verbraucht');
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
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('gruft')  } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
