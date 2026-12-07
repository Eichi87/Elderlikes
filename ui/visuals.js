// Bilder, Ressourcen-Symbole und Schriften eines Pakets (visuals.json, optional).
// Lädt die Dateien als Blob-URLs, setzt Hintergrund und Schriften als CSS-Variablen
// und liefert HTML-Bausteine für Kartenbilder und Symbole. Siehe docs/PACKS.md.
import { safeSvg } from './svg.js';

const MIME = {
  webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', avif: 'image/avif', gif: 'image/gif',
  woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf',
};
const mimeOf = (path) => MIME[path.split('.').pop().toLowerCase()] || 'application/octet-stream';

let def = null;
let urls = new Map(); // Pfad → Blob-URL
let fontFaces = [];
let generation = 0;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function rootStyle() {
  return globalThis.document?.documentElement?.style;
}

/** Entfernt alles, was ein vorheriges Paket gesetzt hat. */
export function reset() {
  generation++;
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls = new Map();
  for (const f of fontFaces) globalThis.document?.fonts?.delete(f);
  fontFaces = [];
  def = null;
  const st = rootStyle();
  if (st) for (const v of ['--pack-bg-image', '--pack-bg-opacity', '--font-head', '--font-body']) st.removeProperty(v);
}

/**
 * Übernimmt visuals.json eines Pakets. `readAsset(pfad)` liefert ArrayBuffer oder null.
 * Muss nach dem Setzen von theme.css aufgerufen werden (Schriften bauen auf dessen Variablen auf).
 * Fehlende oder defekte Dateien werden übersprungen. Rückgabe { loaded, failed }.
 */
export async function configure(visuals, readAsset) {
  reset();
  const gen = generation;
  def = visuals || null;
  if (!def) return { loaded: 0, failed: [] };
  const paths = new Set([def.cover, def.background, ...Object.values(def.cards || {}), ...Object.values(def.icons || {}).map((i) => i && i.file), def.clockFace && def.clockFace.image].filter(Boolean));
  const failed = [];
  let loaded = 0;
  await Promise.all(
    [...paths].map(async (p) => {
      try {
        const data = await readAsset(p);
        if (!data) throw new Error('nicht gefunden');
        if (gen !== generation) return;
        urls.set(p, URL.createObjectURL(new Blob([data], { type: mimeOf(p) })));
        loaded++;
      } catch (e) {
        failed.push(p);
        console.warn(`Bild ${p} nicht ladbar:`, e.message);
      }
    }),
  );
  if (gen !== generation) return { loaded: 0, failed: [] };
  const st = rootStyle();
  if (st && def.background && urls.has(def.background)) {
    st.setProperty('--pack-bg-image', `url("${urls.get(def.background)}")`);
    if (typeof def.backgroundOpacity === 'number') st.setProperty('--pack-bg-opacity', String(def.backgroundOpacity));
  }
  // Schriften: als FontFace laden und vor die Schriftliste aus theme.css setzen.
  const FF = globalThis.FontFace;
  for (const [slot, path] of Object.entries(def.fonts || {})) {
    if (!FF || !st) break;
    try {
      const data = await readAsset(path);
      if (!data) throw new Error('nicht gefunden');
      const family = `elderlikes-pack-${slot}`;
      const face = new FF(family, data);
      await face.load();
      if (gen !== generation) return { loaded: 0, failed: [] };
      document.fonts.add(face);
      fontFaces.push(face);
      const prop = slot === 'head' ? '--font-head' : '--font-body';
      const base = getComputedStyle(document.documentElement).getPropertyValue(prop).trim() || 'sans-serif';
      st.setProperty(prop, `"${family}", ${base}`);
      loaded++;
    } catch (e) {
      failed.push(path);
      console.warn(`Schrift ${path} nicht ladbar:`, e.message);
    }
  }
  return { loaded, failed };
}

/** Blob-URL des Bildes zu einer Karten-ID oder null. */
export function cardUrl(id) {
  const p = def && def.cards && def.cards[id];
  return (p && urls.get(p)) || null;
}

export const hasArt = (id) => !!cardUrl(id);

/** <img> für eine Karte, leer ohne Bild. */
export function artHtml(id, cls = 'art', alt = '') {
  const u = cardUrl(id);
  return u ? `<img class="${cls}" src="${u}" alt="${esc(alt)}" loading="lazy" decoding="async">` : '';
}

/** Titelbild des Pakets oder leer. */
export function coverHtml(alt = '') {
  const u = def && def.cover && urls.get(def.cover);
  return u ? `<img class="cover" src="${u}" alt="${esc(alt)}" decoding="async">` : '';
}

/** Darstellung der Uhr: Stil ('dial' Zifferblatt mit Zeiger, Standard; 'ring' Segmentring; 'hourglass' Sanduhr) und optional ein eigenes Zifferblatt-Bild. */
export function clockFace() {
  const cf = (def && def.clockFace) || {};
  return { style: ['ring', 'hourglass'].includes(cf.style) ? cf.style : 'dial', image: (cf.image && urls.get(cf.image)) || null };
}

/** Symbol für eine Ressource (res_*, clock) oder leer. */
export function iconHtml(key) {
  const ic = def && def.icons && def.icons[key];
  if (!ic) return '';
  if (ic.svg) return `<span class="res-ico" aria-hidden="true">${safeSvg(ic.svg)}</span>`;
  const u = urls.get(ic.file);
  return u ? `<img class="res-ico" src="${u}" alt="" aria-hidden="true">` : '';
}
