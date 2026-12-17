// Tore, Begegnungen, Gruppen und mehrfache Mitternacht (ab 0.19.0, RULES.md §27).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply as apply0, indexPack, applyEffects, pendingChoice } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

/** Vorläufig gelegte Tore (Wahl der Spieler, ab 0.29.0) bleiben in diesen Tests, wo sie liegen. */
function keepGates(pack, s) {
  for (let c = pendingChoice(s, pack); c && c.kind === 'gate'; c = pendingChoice(s, pack)) s = apply0(s, pack, { type: 'choose', index: 0 });
  return s;
}
const apply = (s, pack, a) => keepGates(pack, apply0(s, pack, a));

async function game(format = 'nebelstadt', seed = 3) {
  const pack = await fixturePack();
  const s = keepGates(pack, createGame(pack, { seed, characters: [null], options: { ...setup(format) } }));
  return { pack, s, ix: indexPack(pack) };
}

const gated = (s) => s.board.filter((x) => x && x.gate);
const gates = (s) => s.board.filter((x) => x && x.gateFor);

test('Format mit Toren: Aufbau öffnet ein Tor und sperrt ein Abenteuer', async () => {
  const { s, ix } = await game();
  assert.equal(gates(s).length, 1);
  assert.equal(gated(s).length, 1);
  const portal = gates(s)[0];
  assert.ok(ix.adventures[portal.id].portal);
  assert.equal(gated(s)[0].uid, portal.gateFor);
  assert.equal(gated(s)[0].gate, portal.uid);
  assert.ok(s.board.slice(0, 6).every((x) => ix.adventures[x.id].deck === 'stadt'));
});

test('Gesperrtes Abenteuer kann man nicht betreten', async () => {
  const { pack, s } = await game();
  assert.throws(() => apply(s, pack, { type: 'move', to: gated(s)[0].uid }), /gateBlocked/);
});

test('Ohne Format: openPortal bleibt ein normales Portal', async () => {
  const { s, ix } = await game(null);
  applyEffects(s, ix, [{ type: 'openPortal' }], { pid: 'p1' });
  assert.equal(gates(s).length, 0);
  assert.ok(s.board.some((x) => x && x.portal));
});

test('Mehr Tore als erlaubt: Monster statt Tor', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'openGate' }], { pid: 'p1' });
  assert.equal(gates(s).length, 2);
  const mons = s.board.filter(Boolean).reduce((n, x) => n + x.monsters.length, 0);
  applyEffects(s, ix, [{ type: 'openGate' }], { pid: 'p1' });
  assert.equal(gates(s).length, 2);
  assert.ok(s.log.some((e) => e.key === 'gatesExhausted'));
  assert.ok(s.board.filter(Boolean).reduce((n, x) => n + x.monsters.length, 0) > mons || s.log.some((e) => e.key === 'monsterPoolEmpty'));
});

test('Tor schließen: Portal geht weg, Abenteuer wird versiegelt', async () => {
  const { s, ix } = await game();
  const target = gated(s)[0];
  applyEffects(s, ix, [{ type: 'closeGate' }], { pid: 'p1' });
  assert.equal(gates(s).length, 0);
  const t = s.board.find((x) => x && x.uid === target.uid);
  assert.ok(!t.gate);
  assert.ok(t.sealed);
  assert.ok(s.log.some((e) => e.key === 'gateSealed'));
});

test('Sind alle Abenteuer versiegelt, brechen die Siegel: +1 Verhängnis', async () => {
  const { s, ix } = await game();
  applyEffects(s, ix, [{ type: 'closeGate' }], { pid: 'p1' });
  for (const sl of s.board.slice(0, 6)) sl.sealed = true;
  const doom = s.doom;
  applyEffects(s, ix, [{ type: 'openGate' }], { pid: 'p1' });
  assert.ok(s.log.some((e) => e.key === 'sealsBroken'));
  assert.equal(s.doom, doom + 1);
  assert.equal(gates(s).length, 1);
  assert.ok(s.board.slice(0, 6).every((x) => !x.sealed));
});

test('Begegnung: Abenteuer mit Begegnungssymbol zieht beim Betreten eine Karte', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const free = s.board.slice(0, 6).find((x) => !x.gate);
  free.id = 'marktplatz';
  s.decks.encounter = ['fluesterer'];
  const clue = s.players[0].clues;
  s = apply(s, pack, { type: 'move', to: free.uid });
  assert.ok(s.log.some((e) => e.key === 'encounter' && e.encounter === 'fluesterer'));
  assert.ok(s.players[0].clues >= clue + 2);
  assert.ok(ix.encounters.fluesterer);
});

test('Gruppen: beitreten, nur eine Mitgliedschaft, wechseln per Wahl', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const p = s.players[0];
  applyEffects(s, ix, [{ type: 'joinGroup', group: 'laternenorden' }], { pid: p.id });
  assert.equal(p.group, 'laternenorden');
  applyEffects(s, ix, [{ type: 'joinGroup', group: 'schattengilde' }], { pid: p.id });
  assert.equal(p.group, 'laternenorden');
  assert.equal(s.pending.at(-1).type, 'pick');
  s = apply(s, pack, { type: 'choose', index: 1 });
  assert.equal(s.players[0].group, 'schattengilde');
  applyEffects(s, ix, [{ type: 'leaveGroup' }], { pid: s.players[0].id });
  assert.ok(!s.players[0].group);
});

test('Gruppenaufgabe gilt für Mitglieder als erfüllt; Gruppenbonus beim Sieg', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const free = s.board.slice(0, 6).find((x) => !x.gate);
  free.id = 'laternenhaus';
  free.monsters = [];
  s.players[0].group = 'laternenorden';
  s = apply(s, pack, { type: 'move', to: free.uid });
  assert.ok(s.turn.attempt.solved.includes('t0'));
  assert.ok(s.log.some((e) => e.key === 'groupTask'));
  for (let i = 0; i < 40 && s.turn.attempt && !s.turn.attempt.done; i++) s = apply(s, pack, chooseAction(s, pack));
  if (s.log.some((e) => e.key === 'adventureWon' && e.adventure === 'laternenhaus')) {
    assert.ok(s.log.some((e) => e.key === 'groupReward'));
  }
});

test('Mehrfache Mitternacht in einem Zug kostet Verhängnis', async () => {
  const { pack, s: s0 } = await game();
  let s = s0;
  s.clock = 3;
  s = apply(s, pack, { type: 'move', to: 'base' });
  // Zusatzrunde der Uhr: einmal ganz herum.
  s.turn.crossings = 1;
  const doom = s.doom;
  s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.ok(s.log.some((e) => e.key === 'extraMidnight'));
  assert.ok(s.doom > doom);
});

test('Portal-Abenteuer bestanden: Tor zu, Ziel versiegelt', async () => {
  const { pack, s: s0, ix } = await game();
  let s = s0;
  const portal = gates(s)[0];
  const target = portal.gateFor;
  portal.monsters = [];
  s = apply(s, pack, { type: 'move', to: portal.uid });
  for (let i = 0; i < 60 && s.turn.attempt && !s.turn.attempt.done; i++) s = apply(s, pack, chooseAction(s, pack));
  if (s.log.some((e) => e.key === 'adventureWon' && ix.adventures[e.adventure].portal)) {
    const t = s.board.find((x) => x && x.uid === target);
    assert.ok(t.sealed && !t.gate);
  }
});

test('KI spielt ganze Partien im Torformat', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const pack = await fixturePack();
    let s = createGame(pack, { seed, characters: [null, null], options: { ...setup('nebelstadt')  } });
    for (let i = 0; i < 3000 && !s.result; i++) s = apply(s, pack, chooseAction(s, pack));
    assert.ok(s.result, `Seed ${seed}: Partie endet`);
  }
});
