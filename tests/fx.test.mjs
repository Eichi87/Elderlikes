import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createGame, apply, chooseAction } from '../engine/index.js';
import { diffState, newlySolved, cuesFor, burstFor } from '../ui/fx.js';
import { CUES } from '../ui/sound.js';
import { validatePackData, soundFiles, PACK_FILES } from '../schemas/validator.js';
import { loadSchemas, loadPackDir, ROOT } from '../tools/lib/node-pack.mjs';
import { loadBuiltin } from './helpers.mjs';

const pack = await loadBuiltin('sample-fantasy');
const schemas = await loadSchemas();

test('Rückmeldung: Ressourcenänderungen werden je Figur und für Verhängnis/Siegel erkannt', () => {
  const prev = createGame(pack, { seed: 3, characters: ['ilsa', 'odran'] });
  const next = structuredClone(prev);
  next.players[0].health -= 2;
  next.players[1].clues += 1;
  next.doom += 1;
  next.keys += 2;
  const d = diffState(prev, next);
  assert.deepEqual(d.players[prev.players[0].id], { res_health: -2 });
  assert.deepEqual(d.players[prev.players[1].id], { res_clue: 1 });
  assert.equal(d.res_doom, 1);
  assert.equal(d.res_key, 2);
  // Neue Figur nach einem Verlust: keine Differenz.
  next.players[0].characterId = 'odran';
  assert.equal(diffState(prev, next).players[prev.players[0].id], undefined);
});

test('Rückmeldung: Klänge und Zwischenbild folgen den neuen Verlaufseinträgen', () => {
  const prev = createGame(pack, { seed: 3, characters: [null] });
  const withLog = (...keys) => {
    const s = structuredClone(prev);
    for (const key of keys) s.log.push({ n: ++s.logCount, key });
    return s;
  };
  assert.deepEqual(cuesFor(prev, withLog('taskSolved', 'adventureWon', 'gain')), ['success', 'gain']);
  assert.deepEqual(cuesFor(prev, withLog('adventureFailed', 'lose', 'doom')), ['failure', 'doom', 'hurt']);
  assert.deepEqual(cuesFor(prev, withLog('adventureWon', 'won')), ['victory']);
  assert.equal(burstFor(prev, withLog('adventureWon')), 'good');
  assert.equal(burstFor(prev, withLog('adventureFailed')), 'bad');
  assert.equal(burstFor(prev, withLog('lost', 'adventureFailed')), null);
  for (const c of cuesFor(prev, withLog('midnight', 'devoured', 'monsterSpawned', 'awakened'), 9)) assert.ok(CUES.includes(c), c);
});

test('Rückmeldung: über eine ganze Partie entstehen nur bekannte Klänge, neu gelöste Aufgaben werden erkannt', () => {
  let s = createGame(pack, { seed: 11, characters: [null, null] });
  let solvedSeen = 0;
  for (let i = 0; i < 400 && !s.result; i++) {
    const next = apply(s, pack, chooseAction(s, pack));
    for (const c of cuesFor(s, next)) assert.ok(CUES.includes(c), c);
    solvedSeen += newlySolved(s, next).size;
    diffState(s, next);
    s = next;
  }
  assert.ok(solvedSeen > 0);
});

test('sounds.json: Schema kennt genau die Klänge der App', async () => {
  const schema = JSON.parse(await readFile(join(ROOT, 'schemas', 'sounds.schema.json'), 'utf8'));
  assert.deepEqual(Object.keys(schema.properties.cues.properties), [...CUES]);
  assert.deepEqual(schema.$defs.cue.properties.synth.enum, [...CUES]);
});

async function rawPack(id) {
  const data = {};
  for (const f of Object.keys(PACK_FILES)) data[f] = JSON.parse(await readFile(join(ROOT, 'packs', id, f), 'utf8'));
  // Optionale Moduldatei mitnehmen, sonst fehlen Gruppen und Begegnungen für die Querprüfung.
  try { data['modules.json'] = JSON.parse(await readFile(join(ROOT, 'packs', id, 'modules.json'), 'utf8')); } catch { /* keine */ }
  return data;
}

test('sounds.json: gültige und ungültige Angaben', async () => {
  const data = await rawPack('sample-fantasy');
  const check = (sounds) => validatePackData({ ...data, 'sounds.json': sounds }, schemas).errors;
  assert.deepEqual(check({ cues: { roll: { file: 'sounds/wurf.ogg' }, tap: { off: true }, key: { synth: 'success', volume: 0.5 } } }), []);
  assert.ok(check({ cues: { roll: { file: 'wurf.ogg' } } }).some((e) => e.includes('Format')));
  assert.ok(check({ cues: { gibtsnicht: { off: true } } }).length > 0);
  assert.ok(check({ cues: { roll: { synth: 'tap', off: true } } }).some((e) => e.includes('genau eines')));
  assert.ok(check({ volume: 2 }).some((e) => e.includes('größer')));
  assert.deepEqual(soundFiles({ cues: { a: { file: 'sounds/x.wav' }, b: { file: 'sounds/x.wav' }, c: { off: true } } }), ['sounds/x.wav']);
  assert.deepEqual(soundFiles(null), []);
});

test('Testpaket: eigene Klänge sind gültig, Dateien vorhanden', async () => {
  const res = await loadPackDir(join(ROOT, 'tests', 'fixtures', 'sample-fantasy'));
  assert.deepEqual(res.errors, []);
  assert.ok(res.pack.sounds.cues.key.file);
  for (const f of soundFiles(res.pack.sounds)) await readFile(join(ROOT, 'tests', 'fixtures', 'sample-fantasy', f));
});
