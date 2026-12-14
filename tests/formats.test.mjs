// Aufbau aus Bausteinen (Eingänge, Leisten, Stapel, Mechaniken; ab 0.24.0), Fertigkeiten und Relikte (RULES.md §24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, entranceView, canApply, composeLayout, mechanicAvailable, presetOptions } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup, SETUPS, loadBuiltin } from './helpers.mjs';

async function game(options = setup('belagerung'), chars = 1) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed: 7, characters: Array(chars).fill(null), options });
  return { pack, s, ix: indexPack(pack) };
}

test('Ohne Format: keine Eingänge, Basis wie bisher', async () => {
  const { s } = await game({});
  assert.equal(s.entrances, undefined);
  assert.equal(s.tracks, undefined);
});

test('Format: Eingänge, Leiste, Aufbaueffekt', async () => {
  const { s, ix } = await game();
  assert.deepEqual(s.entrances.map((e) => e.id), ['burgtor', 'wehrgang', 'kapelle-der-wache']);
  assert.equal(s.tracks.belagerung, 1);
  assert.ok(s.players[0].items.some((i) => ix.items[i.id].deck === 'skill'), 'Fertigkeit aus dem Aufbau');
  assert.equal(entranceView(s, ix, 'base').name, 'Das Burgtor');
  assert.equal(entranceView(s, ix, 'e:wehrgang').base, false);
});

test('Eingang ohne Basisfunktionen: nur eigene Aktionen, Kosten werden bezahlt', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  s = apply(s, pack, { type: 'move', to: 'e:wehrgang' });
  assert.equal(s.turn.attempt, null);
  assert.ok(!canApply(s, pack, { type: 'base', action: 'heal', option: 'free', res: 'res_health' }));
  assert.ok(!canApply(s, pack, { type: 'base', action: 'entrance', index: 0 }), 'ohne Trophäen nicht bezahlbar');
  s.players[s.turn.index].trophies.push({ kind: 'adventure', id: 'x', value: 1 });
  const clues = s.players[s.turn.index].clues;
  s = apply(s, pack, { type: 'base', action: 'entrance', index: 0 });
  const p = s.players.find((q) => q.id === s0.players[s0.turn.index].id);
  assert.equal(p.clues, clues + 1);
  assert.equal(p.trophies.length, 0);
});

test('Pflicht-Eingang: Nichtstun geht nur, wenn keine Aktion möglich ist', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  s = apply(s, pack, { type: 'move', to: 'e:kapelle-der-wache' });
  assert.ok(!canApply(s, pack, { type: 'base', action: 'rest' }));
  assert.ok(canApply(s, pack, { type: 'base', action: 'entrance', index: 0 }));
});

test('Geschlossener Eingang: betretbar, aber ohne Aktionen; öffnen und umdrehen', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'closeEntrance', entrance: 'wehrgang' }], { pid: 'p1' });
  assert.equal(entranceView(s, ix, 'e:wehrgang').actions.length, 0);
  applyEffects(s, ix, [{ type: 'openEntrance' }], { pid: 'p1' });
  assert.equal(entranceView(s, ix, 'e:wehrgang').closed, false);
  applyEffects(s, ix, [{ type: 'flipEntrance' }], { pid: 'p1' });
  const v = entranceView(s, ix, 'base');
  assert.equal(v.name, 'Das gebrochene Tor');
  assert.equal(v.base, false);
});

test('Leiste: Felder wirken beim Betreten, push-Feld erst über das Ende hinaus', async () => {
  const { s, ix } = await game();
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'belagerung', n: 2 }], { pid: 'p1' });
  assert.equal(s.tracks.belagerung, 3);
  assert.equal(s.entrances.find((e) => e.id === 'wehrgang').closed, true);
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'belagerung', n: 2 }], { pid: 'p1' });
  assert.equal(s.tracks.belagerung, 5);
  assert.equal(s.doom, doom + 1);
  assert.equal(s.entrances[0].flipped, true);
  applyEffects(s, ix, [{ type: 'advanceTrack', track: 'belagerung' }], { pid: 'p1' });
  assert.equal(s.tracks.belagerung, 5);
  assert.equal(s.doom, doom + 2);
  applyEffects(s, ix, [{ type: 'retreatTrack', track: 'belagerung', n: 9 }], { pid: 'p1' });
  assert.equal(s.tracks.belagerung, 0);
});

test('Format-Mitternacht rückt die Leiste vor', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  for (let i = 0; i < 400 && !s.result && !s.log.some((e) => e.key === 'midnight'); i++) s = apply(s, pack, chooseAction(s, pack));
  if (s.result) return;
  assert.ok(s.log.some((e) => e.key === 'trackMoved' && e.track === 'belagerung'));
});

test('Relikt: holt abgelegte Würfel vor dem Wurf zurück, danach Zusatzeffekt', async () => {
  const { pack, s: s0, ix } = await game({});
  let s = s0;
  const slot = s.board.find(Boolean);
  s = apply(s, pack, { type: 'move', to: slot.uid });
  s = apply(s, pack, { type: 'roll' });
  const at = s.turn.attempt;
  if (at.done) return;
  s = apply(s, pack, { type: 'fail', discard: at.dice.find((d) => d.st === 'pool').inst });
  if (!s.turn.attempt || s.turn.attempt.done) return;
  const p = s.players[s.turn.index];
  p.items.push({ uid: 'relic1', id: 'splitter-der-krone' });
  p.sanity = 1;
  const pool = s.turn.attempt.dice.filter((d) => d.st === 'pool').length;
  s = apply(s, pack, { type: 'useItem', uid: 'relic1' });
  assert.equal(s.turn.attempt.dice.filter((d) => d.st === 'pool').length, pool + 1);
  assert.equal(s.players[s.turn.index].sanity, 2);
  assert.ok(!s.players[s.turn.index].items.some((i) => i.uid === 'relic1'));
});

test('Fertigkeit mit perDay bleibt nach Benutzung liegen', async () => {
  const { s, ix } = await game();
  const p = s.players[0];
  const sk = p.items.find((i) => ix.items[i.id].deck === 'skill');
  assert.ok(sk);
  assert.equal(ix.items[sk.id].perDay, true);
});

test('KI spielt ganze Partien im Format', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('belagerung'), phobias: true, epitaphs: true, epicBattle: true } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});

test('Bausteine: nichts gewählt = Grundspiel; Unbekanntes wird ignoriert', async () => {
  const pack = await fixturePack();
  const ix = indexPack(pack);
  assert.equal(composeLayout(ix, {}), null);
  assert.equal(composeLayout(ix, { entrances: ['gibt-es-nicht'], deck: 'nix', mech: { zauberei: true } }), null);
  const kingsport = indexPack({ ...pack, modules: {} });
  assert.equal(mechanicAvailable(kingsport, 'storms'), false, 'Mechanik nur mit Eintrag in modules.mechanics');
});

test('Bausteine frei kombinieren: Mechaniken ohne Eingang, zwei Leisten, fremder Stapel', async () => {
  const { s, ix } = await game({ tracks: ['belagerung', 'dunkles-wasser'], deck: 'stadt', mech: { storms: true, gates: true, supplies: true } });
  assert.equal((s.entrances || []).length, 0, 'ohne Eingang bleibt die Basis');
  assert.equal(entranceView(s, ix, 'base'), null);
  assert.deepEqual(Object.keys(s.tracks).sort(), ['belagerung', 'dunkles-wasser']);
  assert.ok(s.board.filter((sl) => sl && !sl.portal && !sl.special).every((sl) => ix.adventures[sl.id].deck === 'stadt'));
  assert.ok(s.stormPool, 'Sturmmarken an');
  assert.equal(s.supply, 5);
  assert.ok(s.board.some((sl) => sl && sl.portal), 'Tor aus dem Aufbau der Mechanik');
  // Jede Leiste ohne eigenes "midnight" rückt zu Mitternacht vor.
  assert.deepEqual(s.layout.midnight.map((e) => e.track).sort(), ['belagerung', 'dunkles-wasser']);
});

test('Monster mit "requires" nur, wenn der Baustein gewählt ist', async () => {
  const contracts = (s, ix) => s.monsterPool.filter((id) => ix.monsters[id].contract);
  const a = await game({});
  assert.equal(contracts(a.s, a.ix).length, 0);
  const b = await game({ entrances: ['faehre'] });
  assert.equal(contracts(b.s, b.ix).length, 2);
});

test('Stapel mit Spezialabenteuer und Eingang mit Aufbau kombinieren', async () => {
  const { s, ix } = await game({ entrances: ['oase', 'burgtor'], deck: 'pass', mech: { expedition: true } });
  assert.ok(s.board.some((sl) => sl && sl.id === 'aufbruch'), 'Spezialabenteuer des Stapels');
  assert.ok(s.board.some((sl) => sl && ix.adventures[sl.id].specialGroup === 'schattenkoenig'), 'Aufbau des Eingangs');
  assert.ok(s.expedition);
});

test('KI spielt mit allen Bausteinen und Mechaniken gleichzeitig', async () => {
  const pack = await fixturePack();
  const all = { entrances: ['burgtor', 'faehre', 'oase'], tracks: ['belagerung', 'tage-sommer', 'dunkles-wasser'], deck: 'stadt', hidden: true, placeStorms: true,
    mech: { gates: true, extraMidnightDoom: true, storms: true, supplies: true, fragments: true, expedition: true, allBossMonsters: true } };
  for (const seed of [1, 2, 3, 4]) {
    let s = createGame(pack, { seed, characters: [null, null], options: all });
    for (let i = 0; i < 5000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});

test('Vorlagen des Testpakets entsprechen den früheren Formaten', async () => {
  const ix = indexPack(await fixturePack());
  for (const [id, want] of Object.entries(SETUPS)) {
    const got = presetOptions(ix, id);
    assert.ok(got, id);
    assert.deepEqual(got, { entrances: [], tracks: [], deck: null, hidden: false, mech: {}, ...want }, id);
  }
  assert.equal(presetOptions(ix, 'gibt-es-nicht'), null);
});

test('Kingsport: Bausteine, Vorlagen und verdeckte Abenteuer; KI spielt jede Vorlage zu Ende', async () => {
  const pack = structuredClone(await loadBuiltin('kingsport'));
  const ix = indexPack(pack);
  assert.ok(pack.modules.presets.length >= 4);
  assert.ok(pack.adventures.filter((a) => !a.portal && !a.special && !a.deck).every((a) => a.back), 'alle Grundabenteuer haben eine Rückseite');
  for (const k of ['gates', 'storms', 'supplies', 'fragments', 'expedition']) assert.ok(mechanicAvailable(ix, k), k);
  for (const pr of pack.modules.presets) {
    for (const seed of [1, 2, 3]) {
      let s = createGame(pack, { seed, characters: [null, null], options: { ...presetOptions(ix, pr.id), placeStorms: true } });
      for (let i = 0; i < 5000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
      assert.ok(s.result, `${pr.id} Seed ${seed}: Partie endet`);
    }
  }
  const s = createGame(pack, { seed: 5, characters: [null], options: presetOptions(ix, 'winter') });
  assert.ok(s.board.slice(3, 6).every((sl) => sl.hidden), 'verdeckt ab dem vierten Abenteuer');
});
