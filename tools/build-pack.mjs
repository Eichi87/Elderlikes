#!/usr/bin/env node
// Validiert einen Paketordner und packt ihn als ZIP für den Import in der App.
// Nutzung: node tools/build-pack.mjs <paketordner> [ausgabeordner]
// Aus dem privaten Repository z. B.: node ../Elderlikes/tools/build-pack.mjs packs/mein-paket dist
import { readdir, readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { join, resolve, relative, sep } from 'node:path';
import { loadPackDir } from './lib/node-pack.mjs';
import { createZip } from './lib/zip-writer.mjs';
import { PACK_FILES, OPTIONAL_FILES } from '../schemas/validator.js';

const ALLOWED_DIRS = ['images', 'sounds', 'music', 'fonts'];

async function collect(dir) {
  const out = [];
  for (const f of [...Object.keys(PACK_FILES), ...OPTIONAL_FILES]) {
    try {
      out.push({ name: f, data: await readFile(join(dir, f)) });
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
  for (const sub of ALLOWED_DIRS) {
    const base = join(dir, sub);
    try {
      if (!(await stat(base)).isDirectory()) continue;
    } catch {
      continue;
    }
    const walk = async (d) => {
      for (const e of await readdir(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) await walk(p);
        else out.push({ name: relative(dir, p).split(sep).join('/'), data: await readFile(p) });
      }
    };
    await walk(base);
  }
  return out;
}

async function main() {
  const [, , src, outDir = 'dist'] = process.argv;
  if (!src) {
    console.error('Nutzung: node tools/build-pack.mjs <paketordner> [ausgabeordner]');
    process.exit(2);
  }
  const dir = resolve(src);
  const { pack, errors, counts } = await loadPackDir(dir);
  if (errors.length) {
    console.error(`Paket ungültig (${errors.length} Fehler):`);
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  const files = await collect(dir);
  const zip = createZip(files);
  await mkdir(resolve(outDir), { recursive: true });
  const target = join(resolve(outDir), `${pack.meta.id}-${pack.meta.version}.zip`);
  await writeFile(target, zip);
  console.log(`Paket "${pack.meta.name}" (${pack.meta.id} ${pack.meta.version}) gültig.`);
  console.log('Inhalt: ' + Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', '));
  console.log(`${files.length} Dateien → ${target} (${zip.length} Bytes)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
