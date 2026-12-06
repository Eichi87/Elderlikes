// Laden eingebauter und importierter Pakete im Browser.
import { loadPack, SCHEMA_FILES, PACK_FILES, OPTIONAL_FILES, soundFiles } from '../schemas/validator.js';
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
  // Optionale Dateien (z. B. sounds.json) fehlen oft; offline schlägt fetch dann fehl.
  try {
    const r = await fetch(url);
    return r.ok ? r.text() : null;
  } catch {
    return null;
  }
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

/** Liest eine Binärdatei eines Pakets (z. B. sounds/…) als ArrayBuffer oder null. */
export async function readPackAsset(entry, path) {
  if (entry.source === 'imported') {
    const rec = await db.getPack(entry.id);
    return rec?.assets?.[path] ?? null;
  }
  try {
    const r = await fetch(`packs/${entry.id}/${path}`);
    return r.ok ? r.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Höchstgröße einer einzelnen Audiodatei beim Import. */
export const MAX_ASSET_BYTES = 2 * 1024 * 1024;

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
  // Audiodateien, auf die sounds.json verweist, werden mit gespeichert.
  const assets = {};
  const assetErrors = [];
  for (const f of soundFiles(res.pack.sounds)) {
    const data = files.get(f);
    if (!data) assetErrors.push(`sounds.json: Datei ${f} fehlt im ZIP`);
    else if (data.byteLength > MAX_ASSET_BYTES) assetErrors.push(`${f}: größer als ${MAX_ASSET_BYTES / 1024 / 1024} MB`);
    else assets[f] = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  }
  if (assetErrors.length) return { pack: null, errors: assetErrors, counts: {} };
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
    assets,
  });
  return res;
}
