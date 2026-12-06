import { loadPackDir, ROOT } from '../tools/lib/node-pack.mjs';
import { join } from 'node:path';

export { ROOT };

export async function loadBuiltin(id) {
  const res = await loadPackDir(join(ROOT, 'packs', id));
  if (res.errors.length) throw new Error(res.errors.join('\n'));
  return res.pack;
}

/** Kleines, kontrolliertes Testpaket auf Basis des Beispielpakets. */
export async function fixturePack(overrides = {}) {
  const base = await loadBuiltin('sample-fantasy');
  const pack = structuredClone(base);
  Object.assign(pack, overrides);
  return pack;
}

/** Setzt die Würfelergebnisse des laufenden Versuchs gezielt (nur für Tests). */
export function setFaces(state, faces) {
  const pool = state.turn.attempt.dice.filter((d) => d.st === 'pool');
  faces.slice(0, pool.length).forEach((f, i) => {
    pool[i].face = typeof f === 'string' ? { sym: f } : f;
  });
  return state;
}

export const A = (value) => ({ sym: 'sym_a', value });
