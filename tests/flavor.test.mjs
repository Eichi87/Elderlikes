// Stimmungstexte aus modules.flavor (§31) und die bekannte Rückseite der obersten Stapelkarte (§26).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, flavorList, nextAdventure } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

const FLAVOR = {
  intro: ['Einleitung A', { text: 'Nur gegen einen anderen Erzfeind', boss: 'gibt-es-nicht' }],
  round: ['Runde eins', 'Runde zwei'],
  midnight: ['Mitternacht'],
  victory: ['Sieg'],
  defeat: ['Niederlage'],
};

async function flavorPack() {
  const base = await fixturePack();
  return { ...base, modules: { ...(base.modules || {}), flavor: FLAVOR } };
}

function play(pack, s, steps = 400) {
  for (let i = 0; i < steps && !s.result; i++) {
    const a = chooseAction(s, pack);
    if (!a) break;
    s = apply(s, pack, a);
  }
  return s;
}

test('Flavour: Einleitung beim Aufbau, Erzfeind-Filter greift', async () => {
  const pack = await flavorPack();
  const s = createGame(pack, { seed: 3, characters: [null] });
  const fl = s.log.filter((e) => e.key === 'flavor');
  assert.deepEqual(fl.map((e) => e.text), ['Einleitung A']);
  assert.equal(flavorList(indexPack(pack), s, 'intro').length, 1);
});

test('Flavour: Rundenstart und Mitternacht reihum, ohne den Spielverlauf zu ändern', async () => {
  const pack = await flavorPack();
  const plain = await fixturePack();
  const a = play(pack, createGame(pack, { seed: 5, characters: [null, null] }));
  const b = play(plain, createGame(plain, { seed: 5, characters: [null, null] }));
  const strip = (s) => s.log.filter((e) => e.key !== 'flavor').map(({ n, ...e }) => e);
  assert.deepEqual(strip(a).slice(-50), strip(b).slice(-50), 'gleicher Verlauf mit und ohne Stimmungstexte');
  const rounds = a.log.filter((e) => e.key === 'flavor' && e.kind === 'round').map((e) => e.text);
  assert.ok(rounds.length >= 1);
  if (rounds.length >= 2) assert.deepEqual(rounds.slice(0, 2), ['Runde eins', 'Runde zwei']);
});

test('Verdeckt: oberste Stapelkarte ist bekannt, ausliegende werden übersprungen', async () => {
  const pack = await fixturePack();
  const s = createGame(pack, { seed: 9, characters: [null], options: setup('ueber-den-pass') });
  assert.ok(s.hiddenNew);
  if (!s.decks.adventure.length) assert.equal(nextAdventure(s), null, 'leerer Stapel: wird erst neu gemischt');
  const onBoard = s.board.find(Boolean).id;
  s.decks.adventure = [onBoard, 'nicht-ausliegend'];
  assert.equal(nextAdventure(s), 'nicht-ausliegend');
});
