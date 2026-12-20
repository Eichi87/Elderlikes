// Uhr-Einblendung bleibt lange genug zum Lesen stehen, Namen „Figur (Spieler)“ (0.36.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockHoldMs, figureLabel } from '../ui/news.js';

test('Uhr bleibt länger als bisher stehen (vorher 2,7 s / 5,6 s)', () => {
  assert.ok(clockHoldMs({ text: 'Zug vorbei Noch 3 Züge' }) >= 4000);
  assert.ok(clockHoldMs({ midnight: true, text: 'Mitternacht' }) >= 6600);
  assert.ok(clockHoldMs({ midnight: true, ahead: true, text: 'x' }) > clockHoldMs({ midnight: true, text: 'x' }));
});

test('Längerer Text bekommt mehr Lesezeit, aber höchstens 16 s', () => {
  const short = clockHoldMs({ text: 'Zug vorbei' });
  const long = clockHoldMs({ text: 'Zug vorbei ' + 'Nebel kriecht durch die Gassen. '.repeat(4) });
  assert.ok(long > short + 3000);
  assert.equal(clockHoldMs({ text: 'x'.repeat(2000) }), 16000);
  assert.ok(clockHoldMs({ quick: true, text: 'x' }) >= 2500);
});

test('Figurenname vorne, Spielername in Klammern', () => {
  assert.equal(figureLabel('Ilsa Brandt', 'Daniel'), 'Ilsa Brandt (Daniel)');
  assert.equal(figureLabel('Ilsa Brandt', ''), 'Ilsa Brandt');
  assert.equal(figureLabel('Ilsa Brandt', null), 'Ilsa Brandt');
});
