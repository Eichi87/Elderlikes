// Node-Hilfen zum Laden von Schemas und Paketordnern.
import { readFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMA_FILES, loadPack, soundFiles } from '../../schemas/validator.js';
import { PACK_FORMAT } from '../../engine/version.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export async function loadSchemas() {
  const schemas = {};
  for (const f of SCHEMA_FILES) schemas[f] = JSON.parse(await readFile(join(ROOT, 'schemas', f), 'utf8'));
  return schemas;
}

export function dirReader(dir) {
  return async (file) => {
    try {
      return await readFile(join(dir, file), 'utf8');
    } catch (e) {
      if (e.code === 'ENOENT') return null;
      throw e;
    }
  };
}

export async function loadPackDir(dir) {
  const res = await loadPack(dirReader(dir), await loadSchemas(), { packFormat: PACK_FORMAT });
  if (!res.pack) return res;
  // Verweise auf Audiodateien prüfen (der Validator selbst sieht nur JSON).
  const missing = [];
  for (const f of soundFiles(res.pack.sounds)) {
    try {
      await access(join(dir, f));
    } catch {
      missing.push(`sounds.json: Datei ${f} fehlt`);
    }
  }
  return missing.length ? { pack: null, errors: missing, counts: res.counts } : res;
}
