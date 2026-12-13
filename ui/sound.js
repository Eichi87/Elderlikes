// Soundeffekte: selbst erzeugt mit der Web Audio API, ohne Audiodateien.
// Pakete können einzelne Klänge über sounds.json ersetzen (eigene Datei, anderer
// eingebauter Klang oder stumm). Siehe docs/PACKS.md.

/** Alle Anlässe, für die es einen Klang gibt. Pakete verwenden dieselben Namen. */
export const CUES = Object.freeze([
  'tap', 'select', 'roll', 'solve', 'success', 'failure', 'monster', 'doom', 'key',
  'midnight', 'event', 'gain', 'hurt', 'danger', 'boss', 'turn', 'victory', 'defeat', 'tick', 'tock',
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
  const c = audio();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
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
  const o = ctx.createOscillator();
  const g = ctx.createGain();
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
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter();
  fl.type = filter;
  fl.frequency.setValueAtTime(f, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  fl.Q.value = q;
  const g = ctx.createGain();
  src.connect(fl);
  fl.connect(g);
  g.connect(out);
  const end = env(g, t, { d: dur, ...e });
  src.start(t, Math.random() * 0.5);
  src.stop(end + 0.02);
}

const N = (semi) => 440 * Math.pow(2, semi / 12); // Halbtöne relativ zu A4

/** Eingebaute Klänge. Jeder erhält Ausgang und Startzeit. */
const SYNTH = {
  tap: (o, t) => tone(o, t, { freq: 1200, type: 'sine', peak: 0.08, d: 0.04 }),
  select: (o, t) => tone(o, t, { freq: 900, to: 1300, slide: 0.05, type: 'triangle', peak: 0.14, d: 0.07 }),
  roll: (o, t) => {
    // Rasseln: viele kurze, unregelmäßige Klicks, die leiser werden.
    let x = t;
    for (let i = 0; i < 11; i++) {
      x += 0.025 + Math.random() * 0.045;
      noise(o, x, { f: 1800 + Math.random() * 2200, q: 2.5, dur: 0.03, peak: 0.9 * (1 - i / 14) });
      if (i % 3 === 0) tone(o, x, { freq: 200 + Math.random() * 120, type: 'triangle', peak: 0.12, d: 0.04 });
    }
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
  const c = audio();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const ov = overrides[cue];
  if (ov && ov.off) return;
  const t = c.currentTime + 0.01 + delay;
  const out = c.createGain();
  out.gain.value = packVolume * (ov?.volume ?? 1) * gain;
  out.connect(master);
  try {
    if (ov && ov.buffer) {
      const src = c.createBufferSource();
      src.buffer = ov.buffer;
      src.connect(out);
      src.start(t);
    } else {
      SYNTH[(ov && ov.synth) || cue](out, t);
    }
  } catch (e) {
    console.warn('Klang nicht abspielbar:', cue, e);
  }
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
export async function configure(def, readAsset) {
  overrides = {};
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
        const c = audio();
        if (!data || !c) throw new Error('nicht gefunden');
        const buffer = await c.decodeAudioData(data.slice(0));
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
  packVolume = 1;
}
