// Soundeffekte: selbst erzeugt mit der Web Audio API, ohne Audiodateien.
// Pakete können einzelne Klänge über sounds.json ersetzen (eigene Datei, anderer
// eingebauter Klang oder stumm). Siehe docs/PACKS.md.

/** Alle Anlässe, für die es einen Klang gibt. Pakete verwenden dieselben Namen. */
export const CUES = Object.freeze([
  'tap', 'select', 'roll', 'solve', 'success', 'failure', 'monster', 'doom', 'key',
  'midnight', 'event', 'gain', 'hurt', 'danger', 'boss', 'turn', 'victory', 'defeat', 'tick', 'tock', 'flip',
]);

const STORE_KEY = 'elderlikes.sound';
let ctx = null;
let master = null;
let enabled = readEnabled();
let packVolume = 1;
let overrides = {}; // cue → { buffer, volume } | { synth, volume } | { off: true }

function readEnabled() {
  try {
    return globalThis.localStorage?.getItem(STORE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export const isEnabled = () => enabled;

export function setEnabled(on) {
  enabled = !!on;
  try {
    localStorage.setItem(STORE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* Speicher nicht verfügbar */
  }
  if (enabled) unlock();
}

function audio() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.85;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(ctx.destination);
  return ctx;
}

/** Muss aus einer Nutzeraktion heraus aufgerufen werden (Browser-Autoplay-Regeln). */
export function unlock() {
  if (!enabled) return;
  if (ctx && ctx.state === 'closed') ctx = null;
  const c = audio();
  if (!c) {
    webAudioBroken = true;
    return;
  }
  if (c.state !== 'running') {
    c.resume()
      .then(() => {
        webAudioBroken = c.state !== 'running';
      })
      .catch(() => {
        webAudioBroken = true;
      });
  } else webAudioBroken = false;
}

// ---------------------------------------------------------------- Bausteine

function env(g, t, { a = 0.005, peak = 0.5, d = 0.2, sustain = 0, r = 0.05, hold = 0 }) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  if (sustain > 0) {
    g.gain.exponentialRampToValueAtTime(Math.max(peak * sustain, 0.0002), t + a + d);
    g.gain.setValueAtTime(Math.max(peak * sustain, 0.0002), t + a + d + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + hold + r);
    return t + a + d + hold + r;
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  return t + a + d;
}

function tone(out, t, { freq, to, type = 'sine', slide = 0.1, ...e }) {
  const c = out.context;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + slide);
  o.connect(g);
  g.connect(out);
  const end = env(g, t, e);
  o.start(t);
  o.stop(end + 0.02);
}

let noiseBuf = null;
function noise(out, t, { dur = 0.05, filter = 'bandpass', f = 2500, q = 1, to, ...e }) {
  const c = out.context;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const fl = c.createBiquadFilter();
  fl.type = filter;
  fl.frequency.setValueAtTime(f, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  fl.Q.value = q;
  const g = c.createGain();
  src.connect(fl);
  fl.connect(g);
  g.connect(out);
  const end = env(g, t, { d: dur, ...e });
  src.start(t, Math.random() * 0.5);
  src.stop(end + 0.02);
}

const N = (semi) => 440 * Math.pow(2, semi / 12); // Halbtöne relativ zu A4

/**
 * Holzanschlag (ab 0.32.0): dumpfer Körper der Tischplatte, kurzes Klopfen und ein heller Klick der Würfelkante.
 * `size` 0–1 verschiebt den Klang von klein/hell zu groß/dumpf.
 */
function knock(o, t, { peak = 0.5, size = 0.5 } = {}) {
  const body = 150 + (1 - size) * 140 + Math.random() * 30;
  tone(o, t, { freq: body, to: body * 0.82, slide: 0.08, type: 'sine', a: 0.001, peak: peak * 0.7, d: 0.07 + size * 0.05 });
  noise(o, t, { filter: 'bandpass', f: 700 + Math.random() * 400, q: 1.4, dur: 0.035, a: 0.001, peak: peak * 0.6 });
  noise(o, t, { filter: 'bandpass', f: 3200 + Math.random() * 1800, q: 3, dur: 0.008, a: 0.0005, peak: peak * 0.45 });
}

/** Eingebaute Klänge. Jeder erhält Ausgang und Startzeit. */
const SYNTH = {
  // Antippen und Würfel wählen (ab 0.32.0): Holz statt Piepton.
  tap: (o, t) => knock(o, t, { peak: 0.22, size: 0.2 }),
  select: (o, t) => {
    knock(o, t, { peak: 0.35, size: 0.3 });
    noise(o, t + 0.045, { filter: 'bandpass', f: 4800, q: 4, dur: 0.008, a: 0.0005, peak: 0.2 });
  },
  // Karte umdrehen (ab 0.32.0): Karton wischt durch die Luft und klappt auf den Tisch.
  flip: (o, t) => {
    noise(o, t, { filter: 'bandpass', f: 1400, to: 4200, q: 0.9, dur: 0.16, a: 0.05, peak: 0.22 });
    noise(o, t + 0.17, { filter: 'lowpass', f: 1600, to: 500, dur: 0.05, a: 0.002, peak: 0.45 });
    tone(o, t + 0.17, { freq: 140, to: 110, slide: 0.05, type: 'sine', a: 0.002, peak: 0.18, d: 0.06 });
  },
  roll: (o, t) => {
    // Würfel auf Holz (ab 0.32.0): kurzes Schütteln in der Hand, dann schlägt jeder Würfel auf der
    // Tischplatte auf, springt zwei-, dreimal immer flacher nach, stößt an andere und rollt aus.
    // Die Aufschläge liegen auf der Wurf-Animation (Landung ab etwa 0,3 s, je Würfel 70 ms später).
    for (let i = 0; i < 5; i++) noise(o, t + i * 0.03 + Math.random() * 0.01, { f: 2400 + Math.random() * 1500, q: 3, dur: 0.012, a: 0.001, peak: 0.12 });
    const dice = 5;
    for (let i = 0; i < dice; i++) {
      let x = t + 0.24 + i * 0.07 + Math.random() * 0.025;
      let gap = 0.075 + Math.random() * 0.03;
      let p = 0.75 - i * 0.05;
      for (let b = 0; b < 3; b++) {
        knock(o, x, { peak: p, size: 0.45 + Math.random() * 0.2 });
        x += gap;
        gap *= 0.62;
        p *= 0.45;
      }
      if (Math.random() < 0.5) noise(o, x + 0.02, { f: 4200 + Math.random() * 1500, q: 4, dur: 0.01, a: 0.001, peak: 0.18 });
    }
    noise(o, t + 0.3, { filter: 'lowpass', f: 520, to: 180, dur: 0.45, a: 0.05, peak: 0.16 });
  },
  solve: (o, t) => {
    tone(o, t, { freq: N(7), type: 'triangle', peak: 0.25, d: 0.25 });
    tone(o, t + 0.09, { freq: N(14), type: 'triangle', peak: 0.22, d: 0.4 });
  },
  success: (o, t) => {
    [3, 7, 10, 15].forEach((s, i) => tone(o, t + i * 0.09, { freq: N(s), type: 'triangle', peak: 0.22, d: 0.45 }));
    tone(o, t + 0.36, { freq: N(22), type: 'sine', peak: 0.1, d: 0.8 });
  },
  failure: (o, t) => {
    tone(o, t, { freq: N(-5), to: N(-12), slide: 0.35, type: 'sawtooth', peak: 0.12, d: 0.45 });
    tone(o, t + 0.05, { freq: N(-6), to: N(-13), slide: 0.35, type: 'triangle', peak: 0.18, d: 0.5 });
  },
  monster: (o, t) => {
    tone(o, t, { freq: 75, to: 52, slide: 0.6, type: 'sawtooth', a: 0.05, peak: 0.25, d: 0.7 });
    tone(o, t, { freq: 79, to: 55, slide: 0.6, type: 'sawtooth', a: 0.05, peak: 0.18, d: 0.7 });
    noise(o, t, { filter: 'lowpass', f: 700, to: 200, dur: 0.7, a: 0.08, peak: 0.35 });
  },
  doom: (o, t) => {
    tone(o, t, { freq: 90, to: 38, slide: 0.5, type: 'sine', a: 0.004, peak: 0.7, d: 0.9 });
    noise(o, t, { filter: 'lowpass', f: 400, to: 80, dur: 0.4, peak: 0.4 });
  },
  key: (o, t) => {
    tone(o, t, { freq: N(19), type: 'sine', peak: 0.25, d: 1.4 });
    tone(o, t, { freq: N(19) * 2.76, type: 'sine', peak: 0.06, d: 0.6 });
    tone(o, t + 0.12, { freq: N(26), type: 'sine', peak: 0.16, d: 1.2 });
  },
  midnight: (o, t) => {
    // Glockenschlag mit unharmonischen Obertönen.
    for (const [m, p, d] of [[1, 0.35, 2.4], [2.4, 0.12, 1.4], [3.0, 0.08, 1.0], [4.5, 0.05, 0.7]]) tone(o, t, { freq: 110 * m, type: 'sine', peak: p, d });
    noise(o, t, { filter: 'bandpass', f: 600, q: 0.8, dur: 0.12, peak: 0.12 });
  },
  event: (o, t) => {
    [0, 3, 7].forEach((s, i) => tone(o, t + i * 0.04, { freq: N(s - 12), type: 'triangle', a: 0.15, peak: 0.12, d: 0.3, sustain: 0.6, hold: 0.2, r: 0.5 }));
  },
  gain: (o, t) => tone(o, t, { freq: N(3), to: N(10), slide: 0.12, type: 'triangle', peak: 0.18, d: 0.2 }),
  hurt: (o, t) => {
    tone(o, t, { freq: 260, to: 150, slide: 0.15, type: 'square', peak: 0.14, d: 0.22 });
    noise(o, t, { filter: 'lowpass', f: 900, dur: 0.1, peak: 0.2 });
  },
  danger: (o, t) => {
    tone(o, t, { freq: N(-9), type: 'sawtooth', peak: 0.12, d: 0.6 });
    tone(o, t, { freq: N(-3), type: 'sawtooth', peak: 0.1, d: 0.6 });
    noise(o, t, { filter: 'lowpass', f: 500, dur: 0.3, peak: 0.25 });
  },
  boss: (o, t) => {
    tone(o, t, { freq: 45, to: 60, slide: 1.4, type: 'sawtooth', a: 0.6, peak: 0.3, d: 1.2 });
    tone(o, t, { freq: 67, to: 90, slide: 1.4, type: 'sawtooth', a: 0.6, peak: 0.2, d: 1.2 });
    noise(o, t, { filter: 'lowpass', f: 200, to: 900, dur: 1.4, a: 0.6, peak: 0.3 });
  },
  turn: (o, t) => {
    tone(o, t, { freq: N(0), type: 'sine', peak: 0.14, d: 0.2 });
    tone(o, t + 0.12, { freq: N(7), type: 'sine', peak: 0.14, d: 0.3 });
  },
  victory: (o, t) => {
    [[0, 0], [4, 0.14], [7, 0.28], [12, 0.42]].forEach(([s, d]) => tone(o, t + d, { freq: N(s), type: 'triangle', peak: 0.25, d: 0.35 }));
    for (const s of [0, 4, 7, 12, 16]) tone(o, t + 0.6, { freq: N(s), type: 'triangle', a: 0.02, peak: 0.12, d: 0.3, sustain: 0.6, hold: 0.5, r: 0.8 });
  },
  // Uhrwerk (ab 0.11.0): kurzes, trockenes Klicken; „tock“ etwas tiefer.
  tick: (o, t) => {
    noise(o, t, { filter: 'bandpass', f: 3800, q: 6, dur: 0.018, a: 0.001, peak: 0.55 });
    tone(o, t, { freq: 2100, type: 'square', a: 0.001, peak: 0.035, d: 0.012 });
  },
  tock: (o, t) => {
    noise(o, t, { filter: 'bandpass', f: 2300, q: 6, dur: 0.022, a: 0.001, peak: 0.55 });
    tone(o, t, { freq: 1250, type: 'square', a: 0.001, peak: 0.035, d: 0.015 });
  },
  defeat: (o, t) => {
    [[0, 0], [-2, 0.35], [-4, 0.7], [-9, 1.05]].forEach(([s, d]) => tone(o, t + d, { freq: N(s - 12), type: 'triangle', peak: 0.22, d: 0.6 }));
    tone(o, t + 1.05, { freq: N(-21), type: 'sawtooth', a: 0.05, peak: 0.08, d: 1.6 });
  },
};

// ---------------------------------------------------------------- Abspielen

/** Spielt einen Klang. `delay` in Sekunden, `gain` dämpft (0–1). Ohne Ton oder ohne Web Audio: nichts. */
export function play(cue, delay = 0, gain = 1) {
  if (!enabled || !CUES.includes(cue)) return;
  const ov = overrides[cue];
  if (ov && ov.off) return;
  const vol = packVolume * (ov?.volume ?? 1) * gain;
  // Ausweichweg (ab 0.31.3): über ein Audio-Element wie die Musik, wenn Web Audio nicht läuft
  // oder in den Einstellungen „Kompatibel“ gewählt ist.
  if (useElement()) return playElement(cue, delay, vol);
  const c = audio();
  if (!c) return playElement(cue, delay, vol);
  if (c.state !== 'running') c.resume().catch(() => {});
  const t = c.currentTime + 0.01 + delay;
  const out = c.createGain();
  out.gain.value = vol;
  out.connect(master);
  try {
    render(out, cue, t);
  } catch (e) {
    console.warn('Klang nicht abspielbar:', cue, e);
  }
}

function render(out, cue, t) {
  const ov = overrides[cue];
  if (ov && ov.buffer) {
    const src = out.context.createBufferSource();
    src.buffer = ov.buffer;
    src.connect(out);
    src.start(t);
  } else {
    SYNTH[(ov && ov.synth) || cue](out, t);
  }
}

// ---------------------------------------------------------------- Ausweichweg über Audio-Elemente

const MODE_KEY = 'elderlikes.soundMode';
let mode = readMode();
let webAudioBroken = false;

// Ab 0.34.1 auf Android standardmäßig „Kompatibel“: Auf Daniels Handy (Chrome) bleibt Web Audio stumm,
// obwohl es „läuft“ meldet; das Audio-Element (wie die Musik) ist dort hörbar.
export function defaultMode(ua = globalThis.navigator?.userAgent || '') {
  return /Android/.test(ua) ? 'element' : 'auto';
}

function readMode() {
  try {
    const v = globalThis.localStorage?.getItem(MODE_KEY);
    return v === 'element' || v === 'auto' ? v : defaultMode();
  } catch {
    return defaultMode();
  }
}

/** Klangausgabe: 'auto' (Web Audio, bei Problemen Audio-Element) oder 'element' (immer Audio-Element). */
export const getMode = () => mode;
export function setMode(m) {
  mode = m === 'element' ? 'element' : 'auto';
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* egal */
  }
}

function useElement() {
  return typeof Audio !== 'undefined' && (mode === 'element' || webAudioBroken);
}

const LONG = new Set(['victory', 'defeat', 'boss', 'midnight', 'key', 'event']);
const rendered = new Map(); // cue → Promise<string[]> (Blob-URLs, für den Wurf mehrere Varianten)

/** Rechnet einen Klang einmal offline in eine WAV-Datei um. */
async function renderUrl(cue) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!OAC) return null;
  const ov = overrides[cue];
  const rate = 44100;
  const secs = ov?.buffer ? Math.min(8, ov.buffer.duration + 0.1) : LONG.has(cue) ? 3.6 : 1.4;
  const oc = new OAC(1, Math.ceil(rate * secs), rate);
  const g = oc.createGain();
  g.gain.value = 0.85;
  g.connect(oc.destination);
  render(g, cue, 0.005);
  const buf = await oc.startRendering();
  return URL.createObjectURL(new Blob([wav(buf)], { type: 'audio/wav' }));
}

function urlsFor(cue) {
  if (!rendered.has(cue)) {
    const n = cue === 'roll' ? 3 : 1;
    rendered.set(cue, Promise.all(Array.from({ length: n }, () => renderUrl(cue))).catch(() => []));
  }
  return rendered.get(cue);
}

function playElement(cue, delay, vol) {
  if (typeof Audio === 'undefined') return;
  urlsFor(cue).then((urls) => {
    const list = urls.filter(Boolean);
    if (!list.length) return;
    const el = new Audio(list[Math.floor(Math.random() * list.length)]);
    el.volume = Math.max(0, Math.min(1, vol));
    const go = () => el.play().catch(() => {});
    if (delay > 0) setTimeout(go, delay * 1000);
    else go();
  });
}

/** 16-Bit-PCM-WAV aus einem AudioBuffer (Mono). */
export function wav(buf) {
  const data = buf.getChannelData(0);
  const n = data.length;
  const out = new DataView(new ArrayBuffer(44 + n * 2));
  const str = (o, x) => [...x].forEach((ch, i) => out.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  out.setUint32(4, 36 + n * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, buf.sampleRate, true);
  out.setUint32(28, buf.sampleRate * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  str(36, 'data');
  out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 0x7fff, true);
  return out.buffer;
}

/**
 * Ton testen (ab 0.31.3): spielt erst über Web Audio, dann über ein Audio-Element und meldet den Zustand.
 * Muss aus einer Nutzergeste heraus aufgerufen werden.
 */
export async function diagnose() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  const c = audio();
  if (c && c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  const info = {
    enabled,
    mode,
    webAudio: !!AC,
    state: c ? c.state : null,
    sampleRate: c ? c.sampleRate : null,
    element: typeof Audio !== 'undefined',
    packSounds: Object.values(overrides).filter((o) => o.buffer).length,
  };
  if (c && c.state === 'running') {
    const out = c.createGain();
    out.gain.value = 1;
    out.connect(master);
    SYNTH.turn(out, c.currentTime + 0.02);
  }
  if (info.element) setTimeout(() => playElement('success', 0, 1), 900);
  return info;
}

/** Mehrere Klänge nacheinander mit kleinem Abstand. */
export function playSequence(cues, gap = 0.28) {
  cues.forEach((cue, i) => play(cue, i * gap));
}

/**
 * Übernimmt die Klänge eines Pakets. `def` ist der Inhalt von sounds.json (oder null),
 * `readAsset(pfad)` liefert die Datei als ArrayBuffer oder null.
 * Fehlerhafte Dateien fallen auf den eingebauten Klang zurück.
 */
/** Dekodiert ohne den Wiedergabe-Kontext anzulegen (der entsteht erst bei der ersten Geste). */
function decode(data) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const c = OAC ? new OAC(1, 1, 44100) : audio();
  if (!c) return Promise.reject(new Error('kein Web Audio'));
  return new Promise((res, rej) => {
    const p = c.decodeAudioData(data, res, rej);
    if (p && p.then) p.then(res, rej);
  });
}

export async function configure(def, readAsset) {
  overrides = {};
  rendered.clear();
  packVolume = def && typeof def.volume === 'number' ? def.volume : 1;
  if (!def || !def.cues) return { loaded: 0, failed: [] };
  const failed = [];
  let loaded = 0;
  for (const [cue, spec] of Object.entries(def.cues)) {
    if (!CUES.includes(cue) || !spec) continue;
    if (spec.off) overrides[cue] = { off: true };
    else if (spec.synth) overrides[cue] = { synth: spec.synth, volume: spec.volume };
    else if (spec.file) {
      try {
        const data = await readAsset(spec.file);
        if (!data) throw new Error('nicht gefunden');
        const buffer = await decode(data.slice(0));
        overrides[cue] = { buffer, volume: spec.volume };
        loaded++;
      } catch (e) {
        failed.push(spec.file);
        console.warn(`Klang ${spec.file} nicht ladbar, eingebauter Klang wird verwendet:`, e.message);
      }
    }
  }
  return { loaded, failed };
}

export function reset() {
  overrides = {};
  rendered.clear();
  packVolume = 1;
}
