import { loadPackDir, ROOT } from '../tools/lib/node-pack.mjs';
import { join } from 'node:path';

export { ROOT };

/** Ordner eines Pakets; das Testpaket „sample-fantasy“ liegt als eingefrorene Kopie unter tests/fixtures,
 * damit das ausgelieferte Fantasy-Paket wachsen kann, ohne die Tests zu verändern. */
export function packDir(id) {
  return id === 'sample-fantasy' ? join(ROOT, 'tests', 'fixtures', id) : join(ROOT, 'packs', id);
}

export async function loadBuiltin(id) {
  const res = await loadPackDir(packDir(id));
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

/** Aufbau-Bausteine des Testpakets wie in den früheren Spielformaten (ab 0.24.0 frei kombinierbar). */
export const SETUPS = Object.freeze({
  belagerung: { entrances: ['burgtor', 'wehrgang', 'kapelle-der-wache'], tracks: ['belagerung'] },
  'ueber-den-pass': { entrances: ['burgtor'], deck: 'pass', hidden: true },
  nebelstadt: { entrances: ['burgtor'], deck: 'stadt', mech: { gates: true, extraMidnightDoom: true } },
  'schneesturm-sommer': { entrances: ['winterlager'], tracks: ['tage-sommer'], hidden: true, mech: { storms: true, supplies: true } },
  'schneesturm-winter': { entrances: ['winterlager'], tracks: ['tage-winter'], hidden: true, mech: { storms: true, supplies: true } },
  flussfahrt: { entrances: ['faehre'], tracks: ['dunkles-wasser'], hidden: true, mech: { fragments: true } },
  gruft: { entrances: ['oase'], hidden: true, mech: { expedition: true, allBossMonsters: true } },
});
/** Optionen für einen Aufbau aus SETUPS; null = Grundspiel. */
export const setup = (name) => (name ? { ...SETUPS[name] } : {});
