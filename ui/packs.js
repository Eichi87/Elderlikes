// Laden eingebauter und importierter Pakete im Browser.
import { loadPack, SCHEMA_FILES, PACK_FILES, OPTIONAL_FILES } from '../schemas/validator.js';
import { PACK_FORMAT } from '../engine/version.js';
import { readZip, stripCommonRoot } from './zip.js';
import { db } from './db.js';

let schemasPromise = null;
export function loadSchemas() {
  if (!schemasPromise) {
    schemasPromise = Promise.all(
      SCHEMA_FILES.map((f) =>
        fetch(`schemas/${f}`).then((r) => {
          if (!r.ok) throw new Error(`Schema ${f} nicht ladbar`);
          return r.json();
        }),
      ),
    ).then((list) => Object.fromEntries(SCHEMA_FILES.map((f, i) => [f, list[i]])));
    schemasPromise.catch(() => (schemasPromise = null));
  }
  return schemasPromise;
}

export async function listBuiltin() {
  const r = await fetch('packs/index.json');
  if (!r.ok) return [];
  return (await r.json()).packs;
}

async function fetchText(url) {
  const r = await fetch(url);
  return r.ok ? r.text() : null;
}

export async function loadBuiltinPack(id) {
  return loadPack((file) => fetchText(`packs/${id}/${file}`), await loadSchemas(), { packFormat: PACK_FORMAT });
}

export async function loadImportedPack(id) {
  const rec = await db.getPack(id);
  if (!rec) return { pack: null, errors: ['Paket nicht gefunden'], counts: {} };
  return loadPack(async (file) => rec.files[file] ?? null, await loadSchemas(), { packFormat: PACK_FORMAT });
}

/** Alle verfügbaren Pakete (eingebaut + importiert) mit Kopfdaten. */
export async function listAllPacks() {
  const out = [];
  for (const b of await listBuiltin()) out.push({ ...b, source: 'builtin' });
  try {
    for (const rec of await db.listPacks()) {
      if (out.some((p) => p.id === rec.id)) continue;
      out.push({ id: rec.id, name: rec.name, version: rec.version, description: rec.description, source: 'imported' });
    }
  } catch (e) {
    console.warn('Importierte Pakete nicht lesbar:', e);
  }
  return out;
}

export async function loadAnyPack(entry) {
  return entry.source === 'imported' ? loadImportedPack(entry.id) : loadBuiltinPack(entry.id);
}

/** Importiert eine ZIP-Datei: entpacken, prüfen, speichern. Rückgabe { pack, errors, counts }. */
export async function importZip(file) {
  let files;
  try {
    files = stripCommonRoot(await readZip(await file.arrayBuffer()));
  } catch (e) {
    return { pack: null, errors: [e.message], counts: {} };
  }
  const decoder = new TextDecoder();
  const text = {};
  for (const name of [...Object.keys(PACK_FILES), ...OPTIONAL_FILES]) if (files.has(name)) text[name] = decoder.decode(files.get(name));
  const res = await loadPack(async (f) => text[f] ?? null, await loadSchemas(), { packFormat: PACK_FORMAT });
  if (res.errors.length) return res;
  const builtin = await listBuiltin();
  if (builtin.some((b) => b.id === res.pack.meta.id)) {
    return { pack: null, errors: [`Die ID „${res.pack.meta.id}“ gehört zu einem eingebauten Paket.`], counts: {} };
  }
  await db.putPack({
    id: res.pack.meta.id,
    name: res.pack.meta.name,
    version: res.pack.meta.version,
    description: res.pack.meta.description,
    importedAt: new Date().toISOString(),
    files: text,
  });
  return res;
}
