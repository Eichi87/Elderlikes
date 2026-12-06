import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createZip } from '../tools/lib/zip-writer.mjs';
import { readZip, stripCommonRoot } from '../ui/zip.js';

test('ZIP: geschriebene Dateien lassen sich wieder lesen (Deflate, UTF-8-Namen)', async () => {
  const files = [
    { name: 'pack.json', data: Buffer.from('{"id":"x","name":"Ärger über Öl"}') },
    { name: 'images/bild.svg', data: Buffer.from('<svg></svg>'.repeat(50)) },
  ];
  const zip = createZip(files);
  const out = await readZip(new Uint8Array(zip));
  assert.equal(new TextDecoder().decode(out.get('pack.json')), '{"id":"x","name":"Ärger über Öl"}');
  assert.equal(out.get('images/bild.svg').length, 11 * 50);
});

test('ZIP: gemeinsamer Wurzelordner wird entfernt', async () => {
  const zip = createZip([{ name: 'mein-paket/pack.json', data: Buffer.from('{}') }]);
  const out = stripCommonRoot(await readZip(new Uint8Array(zip)));
  assert.ok(out.has('pack.json'));
});

test('ZIP: ungültige Dateien und Pfade werden abgelehnt', async () => {
  await assert.rejects(() => readZip(new TextEncoder().encode('kein zip')), /Keine gültige ZIP-Datei/);
  const evil = createZip([{ name: '../boese.json', data: Buffer.from('{}') }]);
  await assert.rejects(() => readZip(new Uint8Array(evil)), /Unzulässiger Pfad/);
});
