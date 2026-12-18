// Verhängnisleiste ab 0.12.0: Sonderfelder mit eigenen Effekten (`doomSpaces`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, indexPack, applyEffects, doomSpacesOf } from '../engine/game.js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { validatePackData, PACK_FILES } from '../schemas/validator.js';
import { loadSchemas, ROOT } from '../tools/lib/node-pack.mjs';
import { fixturePack } from './helpers.mjs';

const schemas = await loadSchemas();

async function setup(spaces) {
  const pack = await fixturePack();
  pack.bosses[0].doomSpaces = spaces;
  const s = createGame(pack, { seed: 7, characters: [pack.characters[0].id, pack.characters[1].id] });
  return { pack, s, ix: indexPack(pack) };
}

test('Sonderfeld wirkt beim Betreten, auch über mehrere Felder hinweg', async () => {
  const { s, ix } = await setup([{ at: 2, effects: [{ type: 'lose', res: 'res_health', amount: 1, target: 'all' }] }]);
  const before = s.players.map((p) => p.health);
  applyEffects(s, ix, [{ type: 'addDoom', n: 2 }], { pid: s.players[0].id });
  assert.equal(s.doom, 2);
  assert.deepEqual(s.players.map((p) => p.health), before.map((h) => h - 1));
  assert.ok(s.log.some((e) => e.key === 'doomSpace' && e.at === 2));
});

test('Sonderfeld wirkt erneut, wenn Verhängnis entfernt und wieder hinzugefügt wird', async () => {
  const { s, ix } = await setup([{ at: 1, effects: [{ type: 'lose', res: 'res_sanity', amount: 1, target: 'all' }] }]);
  const san = s.players[0].sanity;
  applyEffects(s, ix, [{ type: 'addDoom' }, { type: 'removeDoom' }, { type: 'addDoom' }], { pid: s.players[0].id });
  assert.equal(s.players[0].sanity, san - 2);
});

test('Im Endkampf wirken Sonderfelder nicht mehr', async () => {
  const { s, ix } = await setup([{ at: 3, effects: [{ type: 'lose', res: 'res_health', amount: 1, target: 'all' }] }]);
  s.boss.awake = true;
  s.doom = 2;
  const hp = s.players[0].health;
  applyEffects(s, ix, [{ type: 'addDoom', noMonster: true }], { pid: s.players[0].id });
  assert.equal(s.doom, 3);
  assert.equal(s.players[0].health, hp);
});

test('Ohne doomSpaces ändert sich nichts (alte Pakete)', async () => {
  const pack = await fixturePack();
  delete pack.bosses[0].doomSpaces;
  assert.deepEqual(doomSpacesOf(indexPack(pack), pack.bosses[0].id), []);
});

test('Validator: Sonderfeld darf nicht auf oder hinter dem letzten Feld liegen und nicht doppelt sein', async () => {
  const data = {};
  for (const f of Object.keys(PACK_FILES)) data[f] = JSON.parse(await readFile(join(ROOT, 'tests', 'fixtures', 'sample-fantasy', f), 'utf8'));
  // Optionale Moduldatei mitnehmen, sonst fehlen Gruppen und Begegnungen für die Querprüfung.
  try { data['modules.json'] = JSON.parse(await readFile(join(ROOT, 'tests', 'fixtures', 'sample-fantasy', 'modules.json'), 'utf8')); } catch { /* keine */ }
  const b = data['bosses.json'][0];
  assert.deepEqual(validatePackData(data, schemas).errors, []);
  b.doomSpaces = [{ at: b.doom, effects: [{ type: 'lose', res: 'res_health', amount: 1 }] }];
  let r = validatePackData(data, schemas);
  assert.ok(r.errors.some((e) => e.includes('doomSpaces')), r.errors.join('\n'));
  b.doomSpaces = [{ at: 2, effects: [] }, { at: 2, effects: [] }];
  r = validatePackData(data, schemas);
  assert.ok(r.errors.some((e) => e.includes('doppelt')), r.errors.join('\n'));
});
