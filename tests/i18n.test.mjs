// Jede Meldung der Engine und jeder Effekttyp braucht einen Text in der Sprachdatei.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const de = JSON.parse(readFileSync(new URL('../ui/i18n/de.json', import.meta.url), 'utf8'));
const engineDir = new URL('../engine/', import.meta.url);
const SPECIAL = new Set(['clockTick']); // hat eigene Varianten (clockTickLast, clockTickMidnight)

test('jeder Log-Schlüssel der Engine hat einen Text', () => {
  const keys = new Set();
  for (const f of readdirSync(engineDir).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(new URL(f, engineDir), 'utf8');
    for (const m of src.matchAll(/log\(s, '(\w+)'[,)]/g)) keys.add(m[1]);
  }
  const missing = [...keys].filter((k) => !SPECIAL.has(k) && !de['log.' + k]);
  assert.deepEqual(missing, []);
  for (const v of ['clockTick', 'clockTickLast', 'clockTickMidnight']) assert.ok(de['log.' + v], v);
});

test('jeder Effekttyp des Schemas hat einen Text', () => {
  const common = JSON.parse(readFileSync(new URL('../schemas/common.schema.json', import.meta.url), 'utf8'));
  const types = JSON.stringify(common).match(/"type":\{"enum":\[([^\]]+)\]/);
  const list = (types ? types[1] : '').split(',').map((x) => x.replace(/"/g, '')).filter(Boolean);
  assert.ok(list.length > 10, 'Effekttypen gefunden');
  const missing = list.filter((k) => !de['eff.' + k]);
  assert.deepEqual(missing, []);
});
