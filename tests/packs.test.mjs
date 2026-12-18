import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadPackDir, loadSchemas, ROOT } from '../tools/lib/node-pack.mjs';
import { validatePackData, PACK_FILES } from '../schemas/validator.js';
import { PACK_FORMAT } from '../engine/version.js';
import { packDir } from './helpers.mjs';

const schemas = await loadSchemas();

async function rawPack(id) {
  const data = {};
  for (const f of Object.keys(PACK_FILES)) data[f] = JSON.parse(await readFile(join(packDir(id), f), 'utf8'));
  // Optionale Moduldatei mitnehmen, sonst fehlen Gruppen und Begegnungen für die Querprüfung.
  try { data['modules.json'] = JSON.parse(await readFile(join(packDir(id), 'modules.json'), 'utf8')); } catch { /* keine */ }
  return data;
}

test('Kingsport-Paket ist gültig und hat den vereinbarten Umfang', async () => {
  const { errors, counts } = await loadPackDir(join(ROOT, 'packs', 'kingsport'));
  assert.deepEqual(errors, []);
  assert.equal(counts.bosses, 3);
  assert.equal(counts.adventures, 24);
  assert.equal(counts.characters, 8);
  assert.equal(counts.monsters, 12);
  assert.equal(counts.events, 20);
  assert.equal(counts.items, 24);
  for (const d of ['item_common', 'item_rare', 'spell', 'ally']) assert.equal(counts[d], 6, d);
});

test('Testpaket ist gültig', async () => {
  const { errors, counts } = await loadPackDir(join(ROOT, 'tests', 'fixtures', 'sample-fantasy'));
  assert.deepEqual(errors, []);
  assert.equal(counts.adventures, 6);
  assert.equal(counts.characters, 2);
});

test('packs/index.json nennt genau die eingebauten Pakete mit korrekter Version', async () => {
  const index = JSON.parse(await readFile(join(ROOT, 'packs', 'index.json'), 'utf8'));
  for (const entry of index.packs) {
    const meta = JSON.parse(await readFile(join(ROOT, 'packs', entry.id, 'pack.json'), 'utf8'));
    assert.equal(meta.version, entry.version, entry.id);
    assert.equal(meta.name, entry.name, entry.id);
  }
});

test('Validator meldet fehlende Felder, falsche Werte und kaputte Verweise verständlich', async () => {
  const data = await rawPack('sample-fantasy');
  delete data['characters.json'][0].health;
  data['adventures.json'][0].tasks[0].conds.push({ sym: 'sym_x' });
  data['monsters.json'][0].boss = 'gibt-es-nicht';
  data['items.json'][0].use.die = 'die_unbekannt';
  let res = validatePackData(data, schemas, { packFormat: PACK_FORMAT });
  assert.ok(res.errors.some((e) => e.includes('characters.json[0]') && e.includes('"health" fehlt')), res.errors.join('\n'));
  assert.ok(res.errors.some((e) => e.includes('unzulässiger Wert "sym_x"')), res.errors.join('\n'));
  // Querverweise werden erst nach bestandener Schemaprüfung geprüft
  const data2 = await rawPack('sample-fantasy');
  data2['monsters.json'][0].boss = 'gibt-es-nicht';
  data2['items.json'][0].use.die = 'die_unbekannt';
  data2['pack.json'].packFormat = 99;
  res = validatePackData(data2, schemas, { packFormat: PACK_FORMAT });
  assert.ok(res.errors.some((e) => e.includes('unbekannter Erzfeind')), res.errors.join('\n'));
  assert.ok(res.errors.some((e) => e.includes('addDie braucht einen Bonuswürfel')), res.errors.join('\n'));
  assert.ok(res.errors.some((e) => e.includes('Paketformat 99')), res.errors.join('\n'));
});

test('Validator erkennt doppelte IDs und fehlende Begriffe', async () => {
  const data = await rawPack('sample-fantasy');
  data['events.json'].push({ ...data['events.json'][0] });
  delete data['terms.json'].res_key;
  const res = validatePackData(data, schemas, { packFormat: PACK_FORMAT });
  assert.ok(res.errors.some((e) => e.includes('"res_key" fehlt')), res.errors.join('\n'));
  delete data['terms.json'];
  data['terms.json'] = (await rawPack('sample-fantasy'))['terms.json'];
  const res2 = validatePackData(data, schemas, { packFormat: PACK_FORMAT });
  assert.ok(res2.errors.some((e) => e.includes('doppelt')), res2.errors.join('\n'));
});

test('Validator prüft Bausteine und "requires"', async () => {
  const data = await rawPack('sample-fantasy');
  data['monsters.json'].find((m) => m.requires).requires = { entrance: 'gibt-es-nicht' };
  data['modules.json'].decks[0].specials = ['kein-spezial'];
  data['modules.json'].mechanics.storms.setup = [{ type: 'advanceTrack', track: 'nirgends' }];
  const res = validatePackData(data, schemas, { packFormat: PACK_FORMAT });
  assert.ok(res.errors.some((e) => e.includes('requires: unbekannter Eingang')), res.errors.join('\n'));
  assert.ok(res.errors.some((e) => e.includes('ist kein Spezialabenteuer')), res.errors.join('\n'));
  assert.ok(res.errors.some((e) => e.includes('mechanics.storms.setup') && e.includes('unbekannte Leiste')), res.errors.join('\n'));
});
