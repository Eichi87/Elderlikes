import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingConds, SYM } from '../engine/dice.js';
import { PATTERNS } from '../ui/haptics.js';

const f = (sym, value) => (value ? { sym, value } : { sym });

test('missingConds: fehlendes Einzelsymbol (Leuchtturm: Buch + 3 Füße)', () => {
  const conds = [{ sym: SYM.B }, { sym: SYM.COUNT, n: 3 }];
  const faces = [f(SYM.COUNT, 3), f(SYM.C), f(SYM.C), f(SYM.COUNT, 1), f(SYM.COUNT, 3)];
  assert.deepEqual(missingConds(conds, faces), { conds: [{ sym: SYM.B }], together: false });
  assert.equal(missingConds(conds, [...faces, f(SYM.B)]), null);
});

test('missingConds: Fehlbetrag beim Zählsymbol', () => {
  const m = missingConds([{ sym: SYM.COUNT, n: 5 }], [f(SYM.COUNT, 2), f(SYM.B)]);
  assert.deepEqual(m, { conds: [{ sym: SYM.COUNT, n: 3 }], together: false });
});

test('missingConds: zweites gleiches Symbol fehlt', () => {
  const m = missingConds([{ sym: SYM.B }, { sym: SYM.B }], [f(SYM.B), f(SYM.COUNT, 3)]);
  assert.deepEqual(m, { conds: [{ sym: SYM.B }], together: false });
});

test('missingConds: Joker wird nur einmal gezählt, Fehlbetrag neben Einzelsymbol', () => {
  assert.deepEqual(missingConds([{ sym: SYM.B }, { sym: SYM.C }], [f(SYM.WILD)]).conds, [{ sym: SYM.C }]);
  const m = missingConds([{ sym: SYM.B }, { sym: SYM.COUNT, n: 4 }], [f(SYM.WILD), f(SYM.COUNT, 2)]);
  assert.deepEqual(m.conds, [{ sym: SYM.COUNT, n: 2 }]);
});

test('Vibrationsmuster: spürbar und als Muster, nicht als einzelner Tick', () => {
  for (const [k, p] of Object.entries(PATTERNS)) {
    assert.equal(p.length % 2, 1, `${k} endet mit Vibration`);
    p.forEach((ms, i) => i % 2 === 0 && assert.ok(ms >= 18, `${k}: ${ms} ms`));
    assert.ok(p.length > 1 || p[0] >= 300, `${k} ist mehr als ein kurzer Tick`);
  }
});

test('Würfelwurf: Rattern plus ein Klacken je Würfel, passend zur Animation; mit Folge-Anlass verkettet', async () => {
  const { rollPattern, patternFor } = await import('../ui/haptics.js');
  const p3 = rollPattern(3);
  const p6 = rollPattern(6);
  assert.equal(p6.length - p3.length, 6);
  assert.equal(p6.length % 2, 1);
  const landing = p6.slice(0, 14).reduce((a, b) => a + b, 0);
  assert.equal(landing, 550);
  const both = patternFor(['roll', 'failure'], { dice: 3 });
  assert.equal(both.cue, 'failure');
  assert.deepEqual(both.pattern, [...p3, 160, ...PATTERNS.failure]);
  assert.deepEqual(patternFor(['roll'], { dice: 3 }).pattern, p3);
  assert.equal(patternFor(['tap']), null);
});

import * as haptics from '../ui/haptics.js';

test('Vibrations-Diagnose: Browser erkennen, Test in der Geste, letzter Aufruf', () => {
  assert.equal(haptics.browserKind('Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/131.0 Mobile Safari/537.36'), 'chrome');
  assert.equal(haptics.browserKind('Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'), 'firefox');
  assert.equal(haptics.browserKind('Mozilla/5.0 (Linux; Android 14) SamsungBrowser/26.0 Chrome/121.0 Mobile Safari/537.36'), 'samsung');
  const calls = [];
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Android Chrome/131.0', vibrate: (p) => (calls.push(p), true) } });
  try {
    haptics.setEnabled(true);
    haptics.buzz('failure');
    const d = haptics.diagnose();
    assert.deepEqual(calls.at(-1), [...haptics.TEST_PATTERN]);
    assert.equal(d.supported, true);
    assert.equal(d.test, true);
    assert.equal(d.android, true);
    assert.deepEqual(d.last, { cue: 'failure', ok: true });
  } finally {
    if (nav) Object.defineProperty(globalThis, 'navigator', nav);
    else delete globalThis.navigator;
  }
});

test('Klang-Ausweichweg: WAV-Kopf stimmt, Klangausgabe umschaltbar', async () => {
  const sound = await import('../ui/sound.js');
  const data = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const view = new DataView(sound.wav({ getChannelData: () => data, sampleRate: 44100 }));
  const str = (o, n) => String.fromCharCode(...Array.from({ length: n }, (_, i) => view.getUint8(o + i)));
  assert.equal(str(0, 4), 'RIFF');
  assert.equal(str(8, 4), 'WAVE');
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getUint32(40, true), 10);
  assert.equal(view.getInt16(44 + 3 * 2, true), 0x7fff);
  assert.equal(sound.defaultMode('Mozilla/5.0 (Linux; Android 14) Chrome/131.0'), 'element');
  assert.equal(sound.defaultMode('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'), 'auto');
  sound.setMode('element');
  assert.equal(sound.getMode(), 'element');
  sound.setMode('quatsch');
  assert.equal(sound.getMode(), 'auto');
});
