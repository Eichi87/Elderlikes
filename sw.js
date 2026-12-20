// Service Worker: vollständiger Offline-Betrieb mit versioniertem Cache.
// CACHE_VERSION muss zur App-Version passen (tools/check-version.mjs prüft das).
const CACHE_VERSION = 'elderlikes-0.36.2';

const APP_FILES = [
  './',
  'index.html',
  'manifest.json',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'ui/style.css',
  'ui/app.js',
  'ui/db.js',
  'ui/packs.js',
  'ui/text.js',
  'ui/zip.js',
  'ui/sound.js',
  'ui/fx.js',
  'ui/news.js',
  'ui/music.js',
  'ui/visuals.js',
  'ui/svg.js',
  'ui/stats.js',
  'ui/tutorial.js',
  'ui/haptics.js',
  'ui/look.js',
  'ui/fonts/Alegreya.woff2',
  'ui/fonts/Alegreya-Italic.woff2',
  'ui/saves.js',
  'ui/quickinfo.js',
  'ui/i18n/de.json',
  'engine/index.js',
  'engine/version.js',
  'engine/rng.js',
  'engine/dice.js',
  'engine/game.js',
  'engine/ai.js',
  'schemas/validator.js',
  'schemas/common.schema.json',
  'schemas/pack.schema.json',
  'schemas/terms.schema.json',
  'schemas/dice.schema.json',
  'schemas/characters.schema.json',
  'schemas/adventures.schema.json',
  'schemas/monsters.schema.json',
  'schemas/bosses.schema.json',
  'schemas/events.schema.json',
  'schemas/items.schema.json',
  'schemas/sounds.schema.json',
  'schemas/visuals.schema.json',
  'schemas/modules.schema.json',
  'packs/index.json',
];

const PACK_FILES = ['pack.json', 'terms.json', 'dice.json', 'characters.json', 'adventures.json', 'monsters.json', 'bosses.json', 'events.json', 'items.json', 'theme.css'];
const BUILTIN_PACKS = ['kingsport', 'sterne-sirenen', 'sample-fantasy', 'funken-fabelwesen'];
const PRECACHE = [...APP_FILES, ...BUILTIN_PACKS.flatMap((id) => PACK_FILES.map((f) => `packs/${id}/${f}`))];

// Optionale Paketdateien: sounds.json, visuals.json und die darin genannten Dateien
// (gleiche Logik wie assetList in schemas/validator.js).
function optionalAssets(name, def) {
  const files = [];
  if (name === 'modules.json') return files;
  if (name === 'sounds.json') {
    for (const c of Object.values(def.cues || {})) if (c && c.file) files.push(c.file);
    for (const t of Object.values((def.music && def.music.tracks) || {})) if (t && t.file) files.push(t.file);
  } else {
    files.push(def.cover, def.background, ...Object.values(def.cards || {}), ...Object.values(def.fonts || {}));
    for (const i of Object.values(def.icons || {})) if (i && i.file) files.push(i.file);
  }
  return files.filter(Boolean);
}

// Am HTTP-Cache vorbei laden: Sonst kann ein neuer Offline-Cache noch Dateien der alten
// Version enthalten (GitHub Pages erlaubt Browsern, Dateien 10 Minuten zwischenzuspeichern).
const fresh = (url) => new Request(url, { cache: 'reload' });

async function precacheOptional(cache) {
  for (const id of BUILTIN_PACKS) {
    for (const name of ['sounds.json', 'visuals.json', 'modules.json']) {
      const url = `packs/${id}/${name}`;
      try {
        const res = await fetch(fresh(url));
        if (!res.ok) continue;
        await cache.put(url, res.clone());
        const def = await res.json();
        await cache.addAll([...new Set(optionalAssets(name, def))].map((f) => fresh(`packs/${id}/${f}`)));
      } catch (e) {
        console.warn('Optionale Paketdatei nicht gecacht:', url, e);
      }
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then(async (cache) => {
    await cache.addAll(PRECACHE.map(fresh));
    await precacheOptional(cache);
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('elderlikes-') && k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
