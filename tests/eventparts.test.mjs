// Jedes Ereignis hat einen Sofort-Teil und einen Dauer-Teil bis zur nächsten Mitternacht (Regelheft S. 15, ab 0.35.0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { loadPackDir, ROOT } from '../tools/lib/node-pack.mjs';

const LASTING = ['terror', 'nextMidnight', 'lock', 'rules', 'persistent'];
const has = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : !!v);

for (const id of ['kingsport', 'sample-fantasy', 'sterne-sirenen', 'funken-fabelwesen']) {
  test(`${id}: jedes Ereignis wirkt sofort und bis zur nächsten Mitternacht`, async () => {
    // Ausgelieferte Pakete, nicht das eingefrorene Testpaket unter tests/fixtures.
    const { pack, errors } = await loadPackDir(join(ROOT, 'packs', id));
    assert.deepEqual(errors, []);
    const noNow = pack.events.filter((e) => !has(e.immediate) && !has(e.options)).map((e) => e.id);
    const noLast = pack.events.filter((e) => !LASTING.some((k) => has(e[k]))).map((e) => e.id);
    assert.deepEqual(noNow, [], 'ohne Sofort-Teil');
    assert.deepEqual(noLast, [], 'ohne Dauer-Teil');
  });
}
