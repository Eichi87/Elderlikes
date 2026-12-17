// Regelprüfung 2026-12-17 (RULES.md §32): Aufträge zu Beginn der Uhrphase, Effekte für eine Figur nach Wahl.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, indexPack, applyEffects, pendingChoice, isEntranceLoc } from '../engine/game.js';
import { chooseAction } from '../engine/ai.js';
import { fixturePack, setup } from './helpers.mjs';

async function game(chars = 1, options = setup('flussfahrt')) {
  const pack = await fixturePack();
  const s = createGame(pack, { seed: 3, characters: Array(chars).fill(null), options });
  return { pack, s, ix: indexPack(pack) };
}

/** Bis zur Bewegungsphase des aktiven Spielers vorspulen (offene Entscheidungen per KI). */
function toMove(pack, s) {
  for (let i = 0; i < 20 && (pendingChoice(s, pack) || s.turn.phase !== 'move'); i++) s = apply(s, pack, chooseAction(s, pack));
  return s;
}

test('Auftrag: Zu Beginn der Uhrphase erfüllbar, der Zug wartet darauf', async () => {
  const { pack, s: s0 } = await game();
  let s = toMove(pack, s0);
  const p = s.players[s.turn.index];
  p.contracts = [{ uid: 'u999', id: 'auftrag-taucher' }];
  p.trophies = [];
  const number = s.turn.number;
  // An den Eingang ziehen und nichts tun: Aktionsphase vorbei, aber keine Trophäen → kein Halt.
  s = apply(s, pack, { type: 'move', to: p.location });
  if (s.turn.phase === 'action') s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.notEqual(s.turn.number, number, 'ohne erfüllbaren Auftrag läuft der Zug durch');

  s = toMove(pack, s);
  const q = s.players[s.turn.index];
  q.contracts = [{ uid: 'u998', id: 'auftrag-taucher' }];
  q.trophies = [{ kind: 'adventure', id: 'x', value: 3 }];
  const n2 = s.turn.number;
  const clock = s.clock;
  s = apply(s, pack, { type: 'move', to: q.location });
  if (s.turn.phase === 'action') s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.turn.phase, 'clock');
  assert.equal(s.turn.number, n2);
  assert.equal(s.clock, clock, 'Uhr noch nicht vorgerückt');
  assert.deepEqual(chooseAction(s, pack), { type: 'contract', uid: 'u998' });
  s = apply(s, pack, { type: 'contract', uid: 'u998' });
  assert.equal(s.players.find((x) => x.id === q.id).contracts.length, 0);
  assert.notEqual(s.turn.number, n2, 'ohne weiteren erfüllbaren Auftrag geht es zur Uhr');
});

test('Auftrag: Uhrphase lässt sich ohne Erfüllen fortsetzen', async () => {
  const { pack, s: s0 } = await game();
  let s = toMove(pack, s0);
  const p = s.players[s.turn.index];
  p.contracts = [{ uid: 'u997', id: 'auftrag-taucher' }];
  p.trophies = [{ kind: 'adventure', id: 'x', value: 3 }];
  const n = s.turn.number;
  s = apply(s, pack, { type: 'move', to: p.location });
  if (s.turn.phase === 'action') s = apply(s, pack, { type: 'base', action: 'rest' });
  assert.equal(s.turn.phase, 'clock');
  assert.throws(() => apply(s, pack, { type: 'roll' }));
  s = apply(s, pack, { type: 'continueClock' });
  assert.notEqual(s.turn.number, n);
  assert.equal(s.players.find((x) => x.id === p.id).contracts.length, 1, 'Auftrag bleibt liegen');
});

test('Figur nach Wahl: target "any" auch für Heilen, Gegenstände und Verluste', async () => {
  const { pack, s: s0, ix } = await game(2, {});
  let s = toMove(pack, s0);
  const [a, b] = s.players;
  a.health = 1;
  b.health = b.maxHealth;
  const pid = s.players[s.turn.index].id;
  applyEffects(s, ix, [{ type: 'healFull', res: 'res_health', target: 'any' }], { pid });
  const c = pendingChoice(s, pack);
  assert.equal(c.kind, 'player');
  assert.equal(c.options[0].target, a.id, 'vorgeschlagen: wer am wenigsten hat');
  const i = c.options.findIndex((o) => o.target === a.id);
  s = apply(s, pack, { type: 'choose', index: i });
  assert.equal(s.players[0].health, s.players[0].maxHealth);

  const before = s.players.map((x) => x.items.length);
  applyEffects(s, ix, [{ type: 'drawItem', deck: 'item_common', target: 'any' }], { pid });
  const c2 = pendingChoice(s, pack);
  s = apply(s, pack, { type: 'choose', index: c2.options.findIndex((o) => o.target === b.id) });
  assert.equal(s.players[1].items.length, before[1] + 1);
  assert.equal(s.players[0].items.length, before[0]);
});

test('Tor: Spieler wählen das gesperrte Abenteuer, versetzte Figuren kehren zurück', async () => {
  const { pack, s: s0 } = await game(1, setup('nebelstadt'));
  let s = s0;
  const c = pendingChoice(s, pack);
  assert.equal(c.kind, 'gate');
  const portal = s.board.find((x) => x && x.gateFor);
  const first = portal.gateFor;
  assert.equal(c.options[0].slot, first, 'Vorschlag ist der vorläufige Platz');
  const other = c.options.findIndex((o) => o.slot !== first);
  s = apply(s, pack, { type: 'choose', index: other });
  const now = s.board.find((x) => x && x.gateFor);
  assert.equal(now.gateFor, c.options[other].slot);
  assert.ok(!s.board.find((x) => x && x.uid === first).gate, 'alter Platz wieder frei');
  assert.equal(s.board.filter((x) => x && x.gate).length, 1);
});

test('Verdeckt ohne Tore: Portal-Abenteuer kommen offen ins Spiel', async () => {
  const { pack, s, ix } = await game(1, setup('ueber-den-pass'));
  const withBack = Object.values(ix.adventures).filter((a) => a.portal && a.back);
  applyEffects(s, ix, [{ type: 'openPortal' }], { pid: s.players[0].id });
  const portal = s.board.find((x) => x && x.portal);
  assert.ok(portal);
  assert.ok(!portal.hidden, `offen (Portale mit Rückseite im Testpaket: ${withBack.length})`);
});
