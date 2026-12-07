import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../tools/lib/node-pack.mjs';
import { checkVersions } from '../tools/check-version.mjs';

test('Versionsangaben sind konsistent (package.json, Engine, Service Worker, Changelog)', async () => {
  const { problems } = await checkVersions();
  assert.deepEqual(problems, []);
});

// Setting-spezifische Begriffe dürfen in Engine, UI-Code, Sprachdatei und Schemas nicht vorkommen.
const FORBIDDEN = ['cthulhu', 'arkham', 'miskatonic', 'lovecraft', 'dagon', 'yog-sothoth', 'innsmouth', 'mythos', 'ermittler', 'älteres zeichen', 'zeichen', 'großer alter', 'nebelpass', 'morvhal', 'runenstein', 'kingsport', 'r\'lyeh'];

async function filesIn(dir, exts) {
  const out = [];
  for (const e of await readdir(join(ROOT, dir), { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await filesIn(p, exts)));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

test('Engine, UI und Schemas sind setting-neutral', async () => {
  const files = [...(await filesIn('engine', ['.js'])), ...(await filesIn('ui', ['.js', '.json', '.css'])), ...(await filesIn('schemas', ['.js', '.json'])), 'index.html', 'sw.js', 'manifest.json'];
  const hits = [];
  for (const f of files) {
    const text = (await readFile(join(ROOT, f), 'utf8')).toLowerCase();
    for (const w of FORBIDDEN) if (text.includes(w)) hits.push(`${f}: ${w}`);
  }
  // Ausnahme: Der Service Worker und die Paketliste müssen die IDs der eingebauten Pakete kennen.
  const allowed = hits.filter((h) => !(h.startsWith('sw.js: kingsport')));
  assert.deepEqual(allowed, []);
});

test('Service Worker cacht alle App-Dateien und eingebauten Pakete', async () => {
  const sw = await readFile(join(ROOT, 'sw.js'), 'utf8');
  const appBlock = sw.match(/APP_FILES = \[([\s\S]*?)\];/)[1];
  const list = [...appBlock.matchAll(/'([^']+\.(?:js|json|css|html|png|svg))'/g)].map((m) => m[1]);
  const packFiles = sw.match(/PACK_FILES = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((x) => x.slice(1, -1));
  const index0 = JSON.parse(await readFile(join(ROOT, 'packs', 'index.json'), 'utf8'));
  for (const p of index0.packs) for (const f of packFiles) await access(join(ROOT, 'packs', p.id, f));
  for (const f of list) await access(join(ROOT, f));
  const needed = [...(await filesIn('engine', ['.js'])), ...(await filesIn('ui', ['.js', '.json', '.css'])), ...(await filesIn('schemas', ['.js', '.json']))];
  for (const f of needed) assert.ok(list.includes(f.split('\\').join('/')), `${f} fehlt in sw.js`);
  const index = JSON.parse(await readFile(join(ROOT, 'packs', 'index.json'), 'utf8'));
  const builtin = sw.match(/BUILTIN_PACKS = \[([^\]]*)\]/)[1];
  for (const p of index.packs) assert.ok(builtin.includes(`'${p.id}'`), `${p.id} fehlt in BUILTIN_PACKS`);
});

test('Keine PDF-Dateien im Repository', async () => {
  const all = await filesIn('.', ['.pdf', '.PDF']).catch(() => []);
  assert.deepEqual(all.filter((f) => !f.includes('node_modules') && !f.startsWith('.git')), []);
});
