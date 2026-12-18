import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, cp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validatePackData, assetList, compareVersions, PACK_FILES, ASSET_LIMITS } from '../schemas/validator.js';
import { loadSchemas, loadPackDir, ROOT } from '../tools/lib/node-pack.mjs';
import { PACK_FORMAT } from '../engine/version.js';
import { safeSvg } from '../ui/svg.js';
import { SCENES } from '../ui/music.js';

const schemas = await loadSchemas();

async function rawPack(id) {
  const data = {};
  for (const f of Object.keys(PACK_FILES)) data[f] = JSON.parse(await readFile(join(ROOT, 'packs', id, f), 'utf8'));
  // Optionale Moduldatei mitnehmen, sonst fehlen Gruppen und Begegnungen für die Querprüfung.
  try { data['modules.json'] = JSON.parse(await readFile(join(ROOT, 'packs', id, 'modules.json'), 'utf8')); } catch { /* keine */ }
  return data;
}

test('visuals.json: gültige Angaben werden angenommen', async () => {
  const data = await rawPack('sample-fantasy');
  const visuals = {
    cover: 'images/titel.webp',
    background: 'images/bg.jpg',
    backgroundOpacity: 0.3,
    cards: { ilsa: 'images/ilsa.png', zisterne: 'images/orte/zisterne.svg', morvhal: 'images/boss.webp', fackel: 'images/fackel.png', nebelwolf: 'images/wolf.png', 'ruhige-nacht': 'images/nacht.png' },
    icons: { res_health: { svg: '<svg viewBox="0 0 1 1"></svg>' }, clock: { file: 'images/uhr.png' } },
    fonts: { head: 'fonts/titel.woff2', body: 'fonts/text.ttf' },
  };
  const res = validatePackData({ ...data, 'visuals.json': visuals }, schemas, { packFormat: PACK_FORMAT });
  assert.deepEqual(res.errors, []);
});

test('visuals.json: Fehler werden verständlich gemeldet', async () => {
  const data = await rawPack('sample-fantasy');
  const check = (v) => validatePackData({ ...data, 'visuals.json': v }, schemas).errors;
  assert.ok(check({ cover: 'titel.webp' }).some((e) => e.includes('Format')));
  assert.ok(check({ cover: 'images/titel.exe' }).some((e) => e.includes('Format')));
  assert.ok(check({ cards: { gibtsnicht: 'images/x.png' } }).some((e) => e.includes('unbekannte Karte "gibtsnicht"')));
  assert.ok(check({ icons: { res_health: { svg: '<svg></svg>', file: 'images/x.png' } } }).some((e) => e.includes('genau eines')));
  assert.ok(check({ icons: { res_unbekannt: { file: 'images/x.png' } } }).some((e) => e.includes('unbekanntes Feld')));
  assert.ok(check({ fonts: { head: 'fonts/x.exe' } }).some((e) => e.includes('Format')));
  assert.ok(check({ backgroundOpacity: 2 }).some((e) => e.includes('größer')));
});

test('sounds.json: Musik je Szene', async () => {
  const data = await rawPack('sample-fantasy');
  const check = (s) => validatePackData({ ...data, 'sounds.json': s }, schemas).errors;
  assert.deepEqual(check({ music: { volume: 0.5, tracks: { game: { file: 'music/loop.mp3' }, boss: { file: 'sounds/boss.ogg', volume: 0.8, loop: true } } } }), []);
  assert.ok(check({ music: { tracks: { menu: { file: 'music/x.mp3' } } } }).some((e) => e.includes('unbekanntes Feld "menu"')));
  assert.ok(check({ music: { tracks: { game: {} } } }).some((e) => e.includes('"file" fehlt')));
  assert.ok(check({ music: { tracks: { game: { file: 'bilder/x.mp3' } } } }).some((e) => e.includes('Format')));
  // Szenen in Schema und Musik-Modul stimmen überein.
  const sch = JSON.parse(await readFile(join(ROOT, 'schemas', 'sounds.schema.json'), 'utf8'));
  assert.deepEqual(Object.keys(sch.properties.music.properties.tracks.properties), [...SCENES]);
});

test('assetList sammelt alle Dateien mit Art, ohne Doppelte', () => {
  const list = assetList({
    sounds: { cues: { roll: { file: 'sounds/a.ogg' }, key: { file: 'sounds/a.ogg' }, tap: { off: true } }, music: { tracks: { game: { file: 'music/g.mp3' } } } },
    visuals: { cover: 'images/c.png', cards: { x: 'images/c.png', y: 'images/y.png' }, icons: { res_key: { file: 'images/k.svg' }, res_doom: { svg: '<svg></svg>' } }, fonts: { head: 'fonts/h.woff2' } },
  });
  assert.deepEqual(list, [
    { path: 'sounds/a.ogg', kind: 'sound' },
    { path: 'music/g.mp3', kind: 'music' },
    { path: 'images/c.png', kind: 'image' },
    { path: 'images/y.png', kind: 'image' },
    { path: 'images/k.svg', kind: 'image' },
    { path: 'fonts/h.woff2', kind: 'font' },
  ]);
  assert.deepEqual(assetList({ sounds: null, visuals: null }), []);
  for (const k of ['sound', 'music', 'image', 'font']) assert.ok(ASSET_LIMITS[k] > 0, k);
});

test('minEngine wird gegen die App-Version geprüft', async () => {
  assert.ok(compareVersions('0.10.0', '0.9.9') > 0);
  assert.equal(compareVersions('1.2.3', '1.2.3'), 0);
  const data = await rawPack('sample-fantasy');
  data['pack.json'].minEngine = '9.0.0';
  const res = validatePackData(data, schemas, { packFormat: PACK_FORMAT, engineVersion: '0.3.0' });
  assert.ok(res.errors.some((e) => e.includes('App-Version 9.0.0')), res.errors.join('\n'));
});

test('validate-pack meldet fehlende und zu große Paketdateien', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'elderlikes-'));
  try {
    await cp(join(ROOT, 'tests', 'fixtures', 'sample-fantasy'), dir, { recursive: true });
    await writeFile(join(dir, 'visuals.json'), JSON.stringify({ cover: 'images/fehlt.png', background: 'images/gross.png' }));
    await writeFile(join(dir, 'images', 'gross.png'), Buffer.alloc(ASSET_LIMITS.image + 1));
    const res = await loadPackDir(dir);
    assert.ok(res.errors.some((e) => e.includes('images/fehlt.png fehlt')), res.errors.join('\n'));
    assert.ok(res.errors.some((e) => e.includes('images/gross.png') && e.includes('erlaubt')), res.errors.join('\n'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('Testpaket: visuals.json gültig, Dateien vorhanden', async () => {
  const res = await loadPackDir(join(ROOT, 'tests', 'fixtures', 'sample-fantasy'));
  assert.deepEqual(res.errors, []);
  assert.ok(res.pack.visuals.cover);
  for (const { path } of res.assets) await readFile(join(ROOT, 'tests', 'fixtures', 'sample-fantasy', path));
});

test('SVG aus Paketen wird bereinigt', () => {
  const evil = '<svg onload="alert(1)"><script>alert(2)</script><a href="https://x.example/"><circle r="1" onclick=\'x()\'/></a><use href="#ok"/><foreignObject><div>x</div></foreignObject><rect style="fill:url(https://x.example/a)" fill="url(#g)"/></svg>';
  const out = safeSvg(evil);
  assert.ok(!/onload|onclick|<script|foreignObject|https:/i.test(out), out);
  assert.ok(out.includes('href="#ok"'), out);
  assert.ok(out.includes('url(#g)'), out);
  assert.ok(out.includes('<circle r="1"'), out);
  // Harmlose Symbole bleiben unverändert.
  const ok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1 1L2 2" stroke="currentColor"/></svg>';
  assert.equal(safeSvg(ok), ok);
});

test('Standardpaket Kingsport: Bilder, Schrift, Musik und Klänge vollständig und sicher', async () => {
  const dir = join(ROOT, 'packs', 'kingsport');
  const res = await loadPackDir(dir);
  assert.deepEqual(res.errors, []);
  const { pack } = res;
  assert.ok(pack.visuals.cover && pack.visuals.background && pack.visuals.fonts.head);
  // Jede Figur, jeder Ort, jedes Monster, jeder Erzfeind und jedes Ereignis hat ein Bild.
  const ids = [...pack.characters, ...pack.adventures, ...pack.monsters, ...pack.bosses, ...pack.events].map((x) => x.id);
  for (const id of ids) assert.ok(pack.visuals.cards[id], `Bild fehlt: ${id}`);
  for (const scene of SCENES) assert.ok(pack.sounds.music.tracks[scene], `Musik fehlt: ${scene}`);
  for (const { path } of res.assets) {
    const data = await readFile(join(dir, path));
    if (path.endsWith('.svg')) {
      const text = data.toString('utf8');
      assert.equal(safeSvg(text), text, `${path} enthält Bereinigbares`);
    }
  }
});

test('visuals.json: Uhr-Darstellung (clockFace) wählbar, Bild wird mitgenommen', async () => {
  const data = await rawPack('sample-fantasy');
  const check = (v) => validatePackData({ ...data, 'visuals.json': v }, schemas, { packFormat: PACK_FORMAT }).errors;
  assert.deepEqual(check({ clockFace: { style: 'dial', image: 'images/zifferblatt.svg' } }), []);
  assert.deepEqual(check({ clockFace: { style: 'ring' } }), []);
  assert.deepEqual(check({ clockFace: { style: 'hourglass' } }), []);
  assert.ok(check({ clockFace: { style: 'sanduhr' } }).length > 0);
  assert.ok(check({ clockFace: { image: 'zifferblatt.svg' } }).some((e) => e.includes('Format')));
  assert.deepEqual(assetList({ visuals: { clockFace: { image: 'images/zifferblatt.svg' } } }), [{ path: 'images/zifferblatt.svg', kind: 'image' }]);
});
