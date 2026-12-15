// Schnellinfo (0.28.0): Inhalt und Lage der Blase, Hilfetexte für alle Schlüssel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tipContent, placeBubble } from '../ui/quickinfo.js';

const de = JSON.parse(readFileSync(new URL('../ui/i18n/de.json', import.meta.url), 'utf8'));
const tr = (k) => de[k] ?? k;

test('Schnellinfo: Kopf aus title, Text aus tip.* oder help.*', () => {
  assert.deepEqual(tipContent({ tip: 'sym_d', title: 'Schrecken' }, tr), { head: 'Schrecken', body: de['tip.sym_d'] });
  assert.deepEqual(tipContent({ tip: 'storms', title: 'Sturm 2/4' }, tr), { head: 'Sturm 2/4', body: de['help.storms'] });
  assert.deepEqual(tipContent({ title: 'Nur Titel' }, tr), { head: 'Nur Titel', body: '' });
  assert.deepEqual(tipContent({ tip: 'unbekannt', label: 'Etwas' }, tr), { head: 'Etwas', body: '' });
  assert.equal(tipContent({}, tr), null);
});

test('Schnellinfo: jeder data-tip im Code hat einen Text', () => {
  const src = ['ui/app.js', 'ui/text.js'].map((f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  const keys = new Set([...src.matchAll(/data-tip="([a-z_]+)"/g)].map((m) => m[1]));
  for (const k of ['sym_a', 'sym_b', 'sym_c', 'sym_d', 'sym_e']) keys.add(k);
  assert.ok(keys.size >= 10);
  const missing = [...keys].filter((k) => !de['tip.' + k] && !de['help.' + k]);
  assert.deepEqual(missing, []);
});

test('Schnellinfo: Blase bleibt im Fenster', () => {
  const view = { width: 360, height: 740 };
  const top = placeBubble({ top: 10, bottom: 40, left: 330, width: 30 }, { width: 200, height: 80 }, view);
  assert.equal(top.above, false, 'oben kein Platz → darunter');
  assert.ok(top.left + 200 <= 360 - 6);
  const low = placeBubble({ top: 600, bottom: 640, left: 0, width: 40 }, { width: 200, height: 80 }, view);
  assert.equal(low.above, true);
  assert.equal(low.left, 6);
});
