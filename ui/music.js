// Hintergrundmusik eines Pakets (sounds.json → music, optional).
// Je Spielsituation ("Szene") ein Stück, das in Schleife läuft und beim Wechsel
// überblendet wird. Ohne Musik im Paket bleibt es still. Siehe docs/PACKS.md.

/** Szenen, für die ein Paket Musik angeben kann. */
export const SCENES = Object.freeze(['setup', 'game', 'boss', 'victory', 'defeat']);
// Fehlt ein Stück, wird ersatzweise dieses gespielt.
const FALLBACK = { boss: 'game' };
const ONCE = new Set(['victory', 'defeat']);
const MIME = { ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', opus: 'audio/ogg', webm: 'audio/webm' };
const STORE_KEY = 'elderlikes.music';
const FADE_MS = 900;

let enabled = readEnabled();
let tracks = {}; // Szene → { url, volume, loop }
let volume = 0.6;
let scene = null;
let current = null; // { el, scene }
let waitingForGesture = false;

function readEnabled() {
  try {
    return globalThis.localStorage?.getItem(STORE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export const isEnabled = () => enabled;
export const hasMusic = () => Object.keys(tracks).length > 0;

export function setEnabled(on) {
  enabled = !!on;
  try {
    localStorage.setItem(STORE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* Speicher nicht verfügbar */
  }
  update();
}

function fade(el, to, done) {
  const from = el.volume;
  const start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / FADE_MS);
    el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step);
    else if (done) done();
  };
  requestAnimationFrame(step);
}

function stopCurrent() {
  if (!current) return;
  const el = current.el;
  current = null;
  fade(el, 0, () => {
    el.pause();
    el.removeAttribute('src');
    el.load();
  });
}

function resolve(name) {
  if (!name) return null;
  if (tracks[name]) return name;
  return FALLBACK[name] && tracks[FALLBACK[name]] ? FALLBACK[name] : null;
}

function retryOnGesture() {
  if (waitingForGesture) return;
  waitingForGesture = true;
  const go = () => {
    waitingForGesture = false;
    globalThis.removeEventListener('pointerdown', go, true);
    globalThis.removeEventListener('keydown', go, true);
    if (current) current.el.play().catch(() => {});
  };
  globalThis.addEventListener('pointerdown', go, true);
  globalThis.addEventListener('keydown', go, true);
}

function update() {
  const want = enabled ? resolve(scene) : null;
  if ((current ? current.scene : null) === want) return;
  stopCurrent();
  if (!want || typeof Audio === 'undefined') return;
  const tr = tracks[want];
  const el = new Audio(tr.url);
  el.loop = tr.loop ?? !ONCE.has(want);
  el.volume = 0;
  current = { el, scene: want };
  const target = Math.min(1, volume * (tr.volume ?? 1));
  el.play()
    .then(() => fade(el, target))
    .catch(() => {
      // Autoplay blockiert: beim nächsten Antippen starten.
      el.volume = target;
      retryOnGesture();
    });
}

/** Wählt die Szene (setup, game, boss, victory, defeat oder null für Stille). */
export function setScene(name) {
  if (name === scene) return;
  scene = name;
  update();
}

/**
 * Übernimmt die Musik eines Pakets. `def` ist sounds.json (oder null),
 * `readAsset(pfad)` liefert ArrayBuffer oder null. Rückgabe { loaded, failed }.
 */
export async function configure(def, readAsset) {
  reset();
  const music = def && def.music;
  if (!music || !music.tracks) return { loaded: 0, failed: [] };
  volume = typeof music.volume === 'number' ? music.volume : 0.6;
  const failed = [];
  for (const [name, tr] of Object.entries(music.tracks)) {
    if (!SCENES.includes(name) || !tr || !tr.file) continue;
    try {
      const data = await readAsset(tr.file);
      if (!data) throw new Error('nicht gefunden');
      const type = MIME[tr.file.split('.').pop().toLowerCase()] || 'audio/mpeg';
      tracks[name] = { url: URL.createObjectURL(new Blob([data], { type })), volume: tr.volume, loop: tr.loop };
    } catch (e) {
      failed.push(tr.file);
      console.warn(`Musik ${tr.file} nicht ladbar:`, e.message);
    }
  }
  update();
  return { loaded: Object.keys(tracks).length, failed };
}

export function reset() {
  stopCurrent();
  for (const t of Object.values(tracks)) URL.revokeObjectURL(t.url);
  tracks = {};
  volume = 0.6;
}

// Im Hintergrund (App gewechselt, Bildschirm aus) pausieren.
globalThis.document?.addEventListener('visibilitychange', () => {
  if (!current) return;
  if (document.hidden) current.el.pause();
  else if (enabled) current.el.play().catch(() => retryOnGesture());
});
