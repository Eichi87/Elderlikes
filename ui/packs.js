// Laden eingebauter und importierter Pakete im Browser.
import { loadPack, SCHEMA_FILES, PACK_FILES, OPTIONAL_FILES, assetList, ASSET_LIMITS, ASSET_TOTAL_LIMIT } from '../schemas/validator.js';
import { PACK_FORMAT, ENGINE_VERSION } from '../engine/version.js';
import { readZip, stripCommonRoot } from './zip.js';
import { db } from './db.js';

const LOAD_OPTS = { packFormat: PACK_FORMAT, engineVersion: ENGINE_VERSION };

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
  return loadPack((file) => fetchText(`packs/${id}/${file}`), await loadSchemas(), LOAD_OPTS);
}

export async function loadImportedPack(id) {
  const rec = await db.getPack(id);
  if (!rec) return { pack: null, errors: ['Paket nicht gefunden'], counts: {} };
  return loadPack(async (file) => rec.files[file] ?? null, await loadSchemas(), LOAD_OPTS);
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

/** Liest eine Binärdatei eines Pakets (z. B. sounds/…, images/…) als ArrayBuffer oder null. */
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

const mb = (n) => `${Math.round((n / 1024 / 1024) * 10) / 10} MB`;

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
  const res = await loadPack(async (f) => text[f] ?? null, await loadSchemas(), LOAD_OPTS);
  if (res.errors.length) return res;
  // Dateien, auf die sounds.json und visuals.json verweisen, werden mit gespeichert.
  const assets = {};
  const assetErrors = [];
  let total = 0;
  for (const { path: f, kind } of assetList(res.pack)) {
    const data = files.get(f);
    if (!data) assetErrors.push(`Datei ${f} fehlt im ZIP`);
    else if (data.byteLength > ASSET_LIMITS[kind]) assetErrors.push(`${f}: größer als ${mb(ASSET_LIMITS[kind])}`);
    else {
      total += data.byteLength;
      assets[f] = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    }
  }
  if (total > ASSET_TOTAL_LIMIT) assetErrors.push(`Paketdateien zusammen größer als ${mb(ASSET_TOTAL_LIMIT)}`);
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
