// Haptik (ab 0.27.0): kurze Vibrationen zu wichtigen Momenten, abgeleitet aus denselben
// Anlässen wie die Klänge (sound.js CUES). Abschaltbar; wo der Browser keine Vibration
// kennt (z. B. iOS Safari), geschieht still nichts und der Schalter wird nicht angezeigt.

const STORE_KEY = 'elderlikes.haptics';

/**
 * Muster je Anlass in Millisekunden (Vibration, Pause, Vibration …). Ab 0.31.2 bilden sie das Ereignis
 * nach statt eines kurzen Ticks (Daniels Wunsch): Kratzen der Feder, Siegel aufdrücken, dumpfer Schlag,
 * Herzschlag, Glockenschläge. Das Antippen selbst vibriert nicht. Der Wurf hat ein eigenes, von der
 * Würfelzahl abhängiges Muster (rollPattern).
 */
export const PATTERNS = Object.freeze({
  // Feder kratzt über das Papier, dann der Haken.
  solve: [18, 22, 18, 22, 18, 22, 18, 70, 45],
  // Siegel: zweimal ansetzen, dann fest aufdrücken.
  key: [20, 45, 20, 45, 200],
  // Karte geschafft: die letzte Zeile wird geschrieben, dann ein kräftiger Abschluss.
  success: [18, 22, 18, 22, 18, 90, 70, 70, 160],
  // Fehlwurf: ein dumpfer, schwerer Schlag.
  failure: [320],
  // Treffer: Schlag mit Nachhall.
  hurt: [150, 70, 50],
  // Verhängnis steigt: ein Sinken, das schwächer wird.
  doom: [220, 110, 120, 110, 60],
  // Ein Monster erscheint: Herzschlag.
  monster: [70, 110, 170, 450, 70, 110, 170],
  danger: [170, 90, 170],
  // Erzfeind: langes, anschwellendes Grollen.
  boss: [30, 30, 40, 30, 60, 30, 90, 30, 140, 30, 400],
  // Mitternacht: drei schwere Glockenschläge.
  midnight: [380, 520, 380, 520, 380],
  victory: [90, 60, 90, 60, 90, 120, 500],
  defeat: [700, 260, 900],
});

// Reihenfolge, falls mehrere Anlässe zusammenfallen: das Wichtigste gewinnt.
const ORDER = ['victory', 'defeat', 'boss', 'midnight', 'danger', 'monster', 'failure', 'hurt', 'doom', 'success', 'key', 'solve'];

/**
 * Würfelwurf passend zur Animation (style.css .die.rolling: 0,55 s Taumeln, je Würfel 70 ms versetzt,
 * dann Landen): erst ein Rattern, das langsamer wird, dann ein kurzes Klacken je landendem Würfel.
 */
export function rollPattern(dice = 6) {
  const n = Math.max(1, Math.min(12, Math.round(dice) || 1));
  const rattle = [30, 30, 28, 34, 26, 38, 24, 44, 22, 52, 20, 62, 18]; // ~430 ms, wird langsamer, endet mit Vibration
  const rattleMs = rattle.reduce((a, b) => a + b, 0);
  const out = [...rattle];
  // Erster Würfel landet nach 550 ms, die übrigen je 70 ms später.
  out.push(Math.max(20, 550 - rattleMs));
  for (let i = 0; i < n; i++) {
    out.push(i === n - 1 ? 45 : 24);
    if (i < n - 1) out.push(46);
  }
  return out;
}

/** Hängt Muster mit einer Pause aneinander (jedes Muster beginnt und endet mit Vibration). */
function chain(a, b, pause = 160) {
  return [...a, pause, ...b];
}

export const isSupported = () => typeof globalThis.navigator?.vibrate === 'function';

export function isEnabled() {
  try {
    return globalThis.localStorage?.getItem(STORE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setEnabled(on) {
  try {
    globalThis.localStorage?.setItem(STORE_KEY, on ? 'on' : 'off');
  } catch {
    /* egal */
  }
}

/** Wichtigster Anlass aus einer Liste von Klang-Anlässen (oder null). */
export function pickCue(cues) {
  for (const c of ORDER) if (cues.includes(c)) return c;
  return null;
}

/** Muster für eine Liste von Anlässen: ggf. der Wurf, danach der wichtigste übrige Anlass. */
export function patternFor(cues, { dice = 6 } = {}) {
  const list = Array.isArray(cues) ? cues : [cues];
  const cue = pickCue(list);
  const roll = list.includes('roll') ? rollPattern(dice) : null;
  if (roll && cue) return { cue, pattern: chain(roll, PATTERNS[cue]) };
  if (roll) return { cue: 'roll', pattern: roll };
  return cue ? { cue, pattern: [...PATTERNS[cue]] } : null;
}

/** Vibriert passend zu den Anlässen. Gibt das verwendete Muster zurück (für Tests). */
export function buzz(cues, opts = {}) {
  const pick = patternFor(cues, opts);
  if (!pick || !isEnabled() || !isSupported()) return null;
  let ok = false;
  try {
    ok = globalThis.navigator.vibrate(pick.pattern) !== false;
  } catch {
    /* nicht unterstützt */
  }
  lastCall = { cue: pick.cue, ok };
  return pick.pattern;
}

/** Letzter Vibrationsaufruf aus dem Spiel (für die Diagnose). */
let lastCall = null;
export const getLastCall = () => lastCall;

/** Muster des Testknopfs: lang genug, dass jedes Gerät es spürbar ausführt. */
export const TEST_PATTERN = Object.freeze([400, 150, 400]);

/** Browser grob aus dem User-Agent (nur für den Diagnose-Hinweis). */
export function browserKind(ua = globalThis.navigator?.userAgent || '') {
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/SamsungBrowser\//.test(ua)) return 'samsung';
  if (/(iPhone|iPad|iPod)/.test(ua)) return 'ios';
  if (/(Chrome|CriOS)\//.test(ua)) return 'chrome';
  return 'other';
}

/**
 * Diagnose (ab 0.28.2), auf Knopfdruck aus dem Menü: führt eine deutliche Testvibration direkt in der
 * Nutzergeste aus und sammelt, was dagegen sprechen kann.
 */
export function diagnose() {
  const nav = globalThis.navigator || {};
  const supported = isSupported();
  let test = null;
  if (supported) {
    try {
      test = nav.vibrate(TEST_PATTERN) !== false;
    } catch {
      test = false;
    }
  }
  let standalone = false;
  try {
    standalone = !!globalThis.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
  } catch {
    /* egal */
  }
  return {
    browser: browserKind(nav.userAgent || ''),
    android: /Android/.test(nav.userAgent || ''),
    standalone,
    supported,
    enabled: isEnabled(),
    activation: nav.userActivation ? !!nav.userActivation.hasBeenActive : null,
    test,
    last: lastCall,
  };
}
