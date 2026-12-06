// Minimaler ZIP-Leser für den Paket-Import (Methoden "stored" und "deflate").
// Nutzt DecompressionStream des Browsers; keine externe Bibliothek nötig.

const MAX_FILES = 200;
const MAX_TOTAL = 20 * 1024 * 1024;

async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Liest eine ZIP-Datei (ArrayBuffer/Uint8Array) und liefert eine Map Pfad → Uint8Array.
 * Wirft Error mit verständlicher Meldung bei ungültigen Dateien.
 */
export async function readZip(input) {
  const buf = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Keine gültige ZIP-Datei.');
  const count = view.getUint16(eocd + 10, true);
  let ptr = view.getUint32(eocd + 16, true);
  if (count > MAX_FILES) throw new Error('ZIP enthält zu viele Dateien.');
  const files = new Map();
  let total = 0;
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) throw new Error('ZIP-Verzeichnis beschädigt.');
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const size = view.getUint32(ptr + 24, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOffset = view.getUint32(ptr + 42, true);
    const name = decoder.decode(buf.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    if (name.includes('..') || name.startsWith('/')) throw new Error(`Unzulässiger Pfad im ZIP: ${name}`);
    total += size;
    if (total > MAX_TOTAL) throw new Error('ZIP ist zu groß.');
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + compSize);
    let data;
    if (method === 0) data = raw.slice();
    else if (method === 8) data = await inflateRaw(raw);
    else throw new Error(`Nicht unterstützte Kompression in ${name}.`);
    files.set(name, data);
  }
  return files;
}

/** Entfernt einen gemeinsamen Wurzelordner (z. B. "mein-paket/pack.json" → "pack.json"). */
export function stripCommonRoot(files) {
  const names = [...files.keys()];
  if (names.includes('pack.json')) return files;
  const roots = new Set(names.map((n) => n.split('/')[0]));
  if (roots.size !== 1) return files;
  const root = [...roots][0] + '/';
  return new Map(names.map((n) => [n.slice(root.length), files.get(n)]));
}
