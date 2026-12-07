// Node-Hilfen zum Laden von Schemas und Paketordnern.
import { readFile, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMA_FILES, loadPack, assetList, ASSET_LIMITS, ASSET_TOTAL_LIMIT } from '../../schemas/validator.js';
import { PACK_FORMAT, ENGINE_VERSION } from '../../engine/version.js';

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
  const res = await loadPack(dirReader(dir), await loadSchemas(), { packFormat: PACK_FORMAT, engineVersion: ENGINE_VERSION });
  if (!res.pack) return res;
  // Verweise auf Bild-, Audio- und Schriftdateien prüfen (der Validator selbst sieht nur JSON).
  const problems = [];
  let total = 0;
  for (const { path: f, kind } of assetList(res.pack)) {
    try {
      const { size } = await stat(join(dir, f));
      total += size;
      if (size > ASSET_LIMITS[kind]) problems.push(`${f}: ${size} Bytes, erlaubt sind ${ASSET_LIMITS[kind]} (${kind})`);
    } catch {
      problems.push(`Datei ${f} fehlt`);
    }
  }
  if (total > ASSET_TOTAL_LIMIT) problems.push(`Paketdateien zusammen ${total} Bytes, erlaubt sind ${ASSET_TOTAL_LIMIT}`);
  return problems.length ? { pack: null, errors: problems, counts: res.counts } : { ...res, assets: assetList(res.pack), assetBytes: total };
}
