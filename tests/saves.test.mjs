// Mehrere Spielstände und Vibration (0.27.0): DOM-freie Hilfen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSlotId, defaultName, displayName, cleanName, sortSaves, shortDate } from '../ui/saves.js';
import * as haptics from '../ui/haptics.js';
import { CUES } from '../ui/sound.js';

test('Spielstände: eindeutige Kennungen, Namen und Sortierung', () => {
  const ids = new Set(Array.from({ length: 200 }, (_, i) => newSlotId(1765800000000 + i)));
  assert.equal(ids.size, 200);
  assert.notEqual(newSlotId(), 'current');
  const iso = new Date(2026, 11, 15, 18, 5).toISOString();
  assert.equal(shortDate(iso), '15.12. 18:05');
  assert.equal(defaultName('Dagon', iso), 'Dagon · 15.12. 18:05');
  assert.equal(displayName({ name: '  Freitagsrunde ' }, 'Dagon'), 'Freitagsrunde');
  assert.equal(displayName({ savedAt: iso }, 'Dagon'), 'Dagon · 15.12. 18:05', 'alter Spielstand ohne Namen');
  assert.equal(cleanName('   '), null);
  assert.equal(cleanName('a   b'), 'a b');
  assert.equal(cleanName('x'.repeat(80)).length, 60);
  const list = sortSaves([
    { slot: 'a', savedAt: '2026-12-01T10:00:00Z', state: {} },
    { slot: 'b', savedAt: '2026-12-03T10:00:00Z', state: {} },
    { slot: 'c', savedAt: '2026-12-02T10:00:00Z' },
  ]);
  assert.deepEqual(list.map((r) => r.slot), ['b', 'a'], 'ohne Zustand ausgelassen, neuester zuerst');
});

test('Vibration: Muster je Anlass, abschaltbar, ohne Unterstützung still', () => {
  for (const k of Object.keys(haptics.PATTERNS)) assert.ok(CUES.includes(k), `${k} ist ein Klang-Anlass`);
  assert.equal(haptics.pickCue(['solve', 'victory', 'roll']), 'victory');
  assert.equal(haptics.pickCue(['event']), null);
  assert.equal(haptics.pickCue(['tap', 'select', 'event']), null);
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const calls = [];
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { vibrate: (p) => calls.push(p) }, configurable: true });
  try {
    assert.deepEqual(haptics.buzz(['failure']), [...haptics.PATTERNS.failure]);
    haptics.setEnabled(false);
    assert.equal(haptics.buzz('midnight'), null);
    haptics.setEnabled(true);
    assert.ok(haptics.buzz('midnight'));
    assert.equal(calls.length, 2);
    Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
    assert.equal(haptics.isSupported(), false);
    assert.equal(haptics.buzz('victory'), null);
  } finally {
    if (nav) Object.defineProperty(globalThis, 'navigator', nav);
    delete globalThis.localStorage;
  }
});
