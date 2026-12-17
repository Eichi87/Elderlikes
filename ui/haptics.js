// Haptik (ab 0.27.0): kurze Vibrationen zu wichtigen Momenten, abgeleitet aus denselben
// Anlässen wie die Klänge (sound.js CUES). Abschaltbar; wo der Browser keine Vibration
// kennt (z. B. iOS Safari), geschieht still nichts und der Schalter wird nicht angezeigt.

const STORE_KEY = 'elderlikes.haptics';

/** Muster je Anlass in Millisekunden (Vibration, Pause, Vibration …). */
// Ab 0.28.1 mindestens 35 ms: kürzere Impulse spüren viele Android-Geräte nicht.
export const PATTERNS = Object.freeze({
  tap: [35],
  select: [35],
  roll: [40],
  solve: [45],
  key: [40, 40, 40],
  success: [40, 50, 40],
  failure: [180],
  monster: [60, 40, 60],
  danger: [120],
  boss: [200, 80, 200],
  midnight: [120, 900, 120, 900, 120],
  victory: [80, 60, 80, 60, 160],
  defeat: [400],
});

// Reihenfolge, falls mehrere Anlässe zusammenfallen: das Wichtigste gewinnt.
const ORDER = ['victory', 'defeat', 'boss', 'midnight', 'danger', 'monster', 'failure', 'success', 'key', 'solve', 'roll', 'select', 'tap'];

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

/** Vibriert passend zum wichtigsten Anlass. Gibt das verwendete Muster zurück (für Tests). */
export function buzz(cues) {
  const cue = pickCue(Array.isArray(cues) ? cues : [cues]);
  if (!cue || !isEnabled() || !isSupported()) return null;
  let ok = false;
  try {
    ok = globalThis.navigator.vibrate(PATTERNS[cue]) !== false;
  } catch {
    /* nicht unterstützt */
  }
  lastCall = { cue, ok };
  return PATTERNS[cue];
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
