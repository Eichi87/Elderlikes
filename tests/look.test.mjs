import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as look from '../ui/look.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('Darstellung: Standard Brettspiel, umschaltbar und gespeichert', () => {
  globalThis.localStorage = fakeStorage();
  globalThis.document = { documentElement: { dataset: {} } };
  assert.equal(look.getLook(), 'board');
  assert.equal(look.toggleLook(), 'clean');
  assert.equal(document.documentElement.dataset.look, 'clean');
  assert.equal(look.getLook(), 'clean');
  assert.equal(look.setLook('quatsch'), 'board');
  delete globalThis.document;
  delete globalThis.localStorage;
});

test('Brettspiel-Look hängt nur an Paketfarben, nicht an festen Settings', async () => {
  const css = await readFile(new URL('../ui/style.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('0.29.0: Brettspiel-Look'));
  for (const v of ['--table', '--paper', '--wood', '--felt']) assert.ok(block.includes(`${v}:`), `${v} hat einen Standardwert`);
  assert.ok(!/url\(["']?https?:/.test(block), 'keine externen Bilder');
  assert.ok(block.includes('[data-look="clean"]'), 'schlichte Darstellung bleibt möglich');
});
