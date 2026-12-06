// Node-Hilfen zum Laden von Schemas und Paketordnern.
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMA_FILES, loadPack } from '../../schemas/validator.js';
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
  return loadPack(dirReader(dir), await loadSchemas(), { packFormat: PACK_FORMAT });
}
