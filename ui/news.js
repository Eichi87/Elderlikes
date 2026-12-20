// Gliederung von Verlaufseinträgen für Meldungen und Verlauf (ab 0.11.0).
// Rein logisch, ohne DOM: sortiert Einträge in Abschnitte (Ursache + Folgen),
// fasst Ressourcenänderungen je Figur zusammen und teilt den Verlauf nach Zügen.

// Verlaufseinträge ohne eigene Meldung (sind am Tisch ohnehin sichtbar).
export const NEWS_SKIP = new Set(['rolled', 'rerolled', 'moved', 'taskSolved', 'dieDiscarded', 'diceDiscarded', 'faceChanged', 'abilityUsed', 'itemUsed', 'diceHeld', 'holdReleased', 'dieAdded', 'clockAdvanced', 'setup', 'focused', 'picked']);
// Im Verlauf (Rucksack) bleiben Ortswechsel und benutzte Gegenstände/Fähigkeiten sichtbar.
export const LOG_SKIP = new Set(['rolled', 'rerolled', 'dieDiscarded', 'diceDiscarded', 'faceChanged', 'diceHeld', 'holdReleased', 'clockAdvanced', 'focused', 'taskSolved']);
// Einträge, die ein eigenes Fenster brauchen.
export const NEWS_BIG = new Set(['searched', 'event', 'monsterSpawned', 'midnight', 'bossAttack', 'devoured', 'newCharacter', 'eliminated', 'awakened', 'portalOpened', 'terror', 'monsterPoolEmpty', 'doomSpace', 'phobiaDrawn', 'epitaph', 'battleCard']);
// Ausgang eines Versuchs: wird als Fenster mit Belohnung bzw. Strafe gezeigt.
export const OUTCOME = new Set(['adventureWon', 'adventureFailed', 'monsterDefeated']);

// Einträge, die einen neuen Abschnitt beginnen; alles danach sind ihre Folgen.
const STARTERS = {
  adventureWon: 'good',
  monsterDefeated: 'good',
  bossHit: 'good',
  adventureFailed: 'bad',
  terror: 'bad',
  bossAttack: 'bad',
  awakened: 'bad',
  doomSpace: 'bad',
  midnight: 'midnight',
  event: 'event',
  clockTick: 'clock',
  searched: 'search',
  stole: 'good',
  adventureDrawn: 'bad',
};

/** Ressourcenänderung eines Eintrags als Effekt (wie in Paketdaten), sonst null. */
export function entryEffect(e) {
  switch (e.key) {
    case 'gain': return { type: 'gain', res: e.res, amount: e.amount };
    case 'lose': return { type: 'lose', res: e.res, amount: e.amount };
    case 'loseMax': return { type: 'loseMax', res: e.res, amount: e.amount };
    case 'healFull': return { type: 'healFull', res: e.res };
    default: return null;
  }
}

/** Änderungen an den gemeinsamen Leisten (Siegel, Verhängnis) als Effekt samt neuem Stand. */
export function boardEffect(e) {
  if (e.key === 'keyGained') return { fx: { type: 'gainKey', n: 1 }, track: 'keys', now: e.keys };
  if (e.key === 'doom') return { fx: { type: 'addDoom', n: 1 }, track: 'doom', now: e.doom };
  if (e.key === 'doomRemoved') return { fx: { type: 'removeDoom', n: 1 }, track: 'doom', now: e.doom };
  return null;
}

/**
 * Zeilen eines Abschnitts: aufeinanderfolgende Änderungen derselben Figur werden zu einer Zeile
 * { kind: 'player', pid, fx: [...] }, Leistenänderungen zu { kind: 'board', items: [...] },
 * alles andere bleibt { kind: 'entry', e }.
 */
export function rowsOf(entries) {
  const rows = [];
  for (const e of entries) {
    const fx = entryEffect(e);
    const last = rows[rows.length - 1];
    if (fx) {
      if (last && last.kind === 'player' && last.pid === e.pid) last.fx.push(fx);
      else rows.push({ kind: 'player', pid: e.pid, fx: [fx] });
      continue;
    }
    const b = boardEffect(e);
    if (b) {
      const same = last && last.kind === 'board' && last.items.find((x) => x.track === b.track && x.fx.type === b.fx.type);
      if (same) {
        same.fx = { ...same.fx, n: same.fx.n + 1 };
        same.now = b.now;
      } else if (last && last.kind === 'board') last.items.push(b);
      else rows.push({ kind: 'board', items: [b] });
      continue;
    }
    rows.push({ kind: 'entry', e });
  }
  return rows;
}

/**
 * Teilt Einträge in Abschnitte { tone, head, rows }. `head` ist der auslösende Eintrag
 * (oder null für Einträge vor dem ersten Auslöser), `rows` seine Folgen (siehe rowsOf).
 */
export function sectionize(entries) {
  const out = [];
  let cur = null;
  for (const e of entries) {
    if (STARTERS[e.key]) {
      cur = { tone: STARTERS[e.key], head: e, items: [] };
      out.push(cur);
      continue;
    }
    if (!cur) {
      cur = { tone: 'neutral', head: null, items: [] };
      out.push(cur);
    }
    cur.items.push(e);
  }
  return out.map(({ tone, head, items }) => ({ tone, head, rows: rowsOf(items) }));
}

/**
 * Neue Einträge nach einer Aktion, aufgeteilt am Zugende (clockTick):
 * `before` = was im Zug geschah, `after` = Folgen des Zugendes (Mitternacht, Ereignis …).
 * clockTick und roundStart erzählt die Uhr-Einblendung, sie fehlen in `after`.
 */
export function splitAtClock(entries) {
  const i = entries.findIndex((e) => e.key === 'clockTick');
  if (i < 0) return { before: entries, after: [], tick: null, round: null, flavor: null };
  const rest = entries.slice(i + 1);
  const round = rest.find((e) => e.key === 'roundStart');
  // Stimmungstext zum Rundenstart (§31) erscheint mit der Uhr, nicht als eigenes Fenster.
  const isRoundFlavor = (e) => e.key === 'flavor' && (e.kind === 'round' || e.kind === 'battle');
  const fl = rest.find(isRoundFlavor);
  return {
    before: entries.slice(0, i),
    after: rest.filter((e) => e.key !== 'roundStart' && !isRoundFlavor(e)),
    tick: entries[i],
    round: round ? round.round : null,
    flavor: fl ? fl.text : null,
  };
}

/**
 * Teilt die Einträge eines Zugs hinter dem Ausgang eines Versuchs an der ersten neu gezogenen Karte
 * (`adventureDrawn`, ab 0.32.1): Was die neue Karte auslöst (z. B. eine Würfelsperre), gehört nicht mehr
 * zur Belohnung des alten Abenteuers, sondern erscheint als eigene Meldung danach.
 */
export function splitAfterOutcome(entries) {
  const o = entries.findLastIndex((e) => OUTCOME.has(e.key));
  const d = o < 0 ? -1 : entries.findIndex((e, i) => i > o && e.key === 'adventureDrawn');
  if (d < 0) return { outcome: entries, later: [] };
  return { outcome: entries.slice(0, d), later: entries.slice(d) };
}

/** Art der Meldung für eine Gruppe von Einträgen: 'outcome', 'big', 'small' oder null (nichts zu melden). */
export function newsKind(entries) {
  const shown = entries.filter((e) => !NEWS_SKIP.has(e.key));
  if (!shown.length) return null;
  if (shown.some((e) => OUTCOME.has(e.key))) return 'outcome';
  if (shown.some((e) => NEWS_BIG.has(e.key))) return 'big';
  return 'small';
}

/**
 * Verlauf nach Zügen: [{ t, r, by, entries }], ältester Zug zuerst. Einträge ohne Zugnummer
 * (Spielstände vor 0.11.0) landen in einem gemeinsamen Block mit t = null.
 */
export function turnsOf(log, skip = LOG_SKIP) {
  const out = [];
  for (const e of log) {
    if (skip.has(e.key)) continue;
    const t = e.t ?? null;
    let cur = out[out.length - 1];
    if (!cur || cur.t !== t) {
      cur = { t, r: e.r ?? null, by: e.by ?? null, entries: [] };
      out.push(cur);
    }
    cur.entries.push(e);
  }
  return out;
}

// ---------------------------------------------------------------- Uhr (ab 0.16.1)

/**
 * Züge bis Mitternacht, den laufenden mitgezählt (Uhr rückt am Zugende vor, §5, §9). Hat die Uhr in diesem Zug
 * Mitternacht schon erreicht (z. B. durch eine Aufgabe mit Zeitkosten), schlägt es am Ende dieses Zugs: dann 1.
 */
export function turnsToMidnight(s, steps) {
  if (s.turn && s.turn.crossed && !s.result) return 1;
  return steps - s.clock;
}

/**
 * Uhr-Einblendung nach einer Aktion, oder null, wenn die Uhr sich nicht bewegt hat. `from`/`to` sind
 * Zeigerstellungen (Viertel bis 12 Uhr, 4 = genau 12). `ahead`: Mitternacht hat geschlagen, die Uhr steht aber
 * schon weiter (Aufgabe mit Zeitkosten plus Zugende, oder ein Ereignis mit „Uhr +1“, §9).
 */
export function clockStep(prev, next, fresh, steps) {
  const midnight = fresh.some((e) => e.key === 'midnight');
  if (next.clock === prev.clock && !midnight) return null;
  return {
    from: steps - prev.clock,
    to: steps - next.clock,
    midnight,
    turnEnd: fresh.some((e) => e.key === 'clockTick'),
    ahead: midnight && next.clock > 0,
  };
}

/**
 * Winkel des Uhrzeigers (Grad ab 12 Uhr) für Stellung `n` und, falls er läuft, ab Stellung `fromN`.
 * Läuft der Zeiger über 12 hinaus, bleibt er dort kurz stehen (`mid`), bevor er weiterläuft.
 */
export function handAngles(n, fromN, steps) {
  const seg = 360 / steps;
  let to = (steps - n) * seg;
  if (fromN === null || fromN === undefined) return { from: to - seg, to, mid: null };
  const from = (steps - fromN) * seg;
  // Über Mitternacht: der Zeiger läuft weiter bis oben, nicht rückwärts.
  if (to <= from) to += 360;
  return { from, to, mid: from < 360 && to > 360 ? 360 : null };
}

/**
 * Kreissegment von `from` bis `to` (Grad, 0 = oben, im Uhrzeigersinn) um die Mitte eines 100er-Zifferblatts.
 * Spannen über 360° (Zeiger über Mitternacht hinaus) gelten als voller Kreis; sonst würde das Großbogen-Flag
 * einen Bogen um den falschen Mittelpunkt zeichnen (0.35.2: grüner Kreis neben der Uhr).
 */
export function arcPath(r, from, to) {
  const span = to - from;
  if (span <= 0) return '';
  const pt = (a) => [50 + r * Math.sin((a * Math.PI) / 180), 50 - r * Math.cos((a * Math.PI) / 180)].map((v) => v.toFixed(2)).join(' ');
  if (span >= 360) return `M50 ${(50 - r).toFixed(2)} A${r} ${r} 0 1 1 50 ${(50 + r).toFixed(2)} A${r} ${r} 0 1 1 50 ${(50 - r).toFixed(2)} Z`;
  return `M50 50 L${pt(from)} A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${pt(to)} Z`;
}

/** Anzeige einer Figur: Figurenname vorne, Spielername in Klammern dahinter („Ilsa (Daniel)“). */
export function figureLabel(character, name) {
  return name ? `${character} (${name})` : character;
}

/**
 * Wie lange die Uhr-Einblendung zwischen den Zügen stehen bleibt (ms). Antippen beendet sie jederzeit.
 * Ab dem Moment, in dem der Text erscheint, bekommt man Lesezeit nach Textlänge (etwa 15 Buchstaben
 * pro Sekunde, mindestens 2,5 s), höchstens 16 s. Um Mitternacht erscheint der Text später.
 */
export function clockHoldMs({ quick = false, midnight = false, ahead = false, text = '' } = {}) {
  const shown = quick ? 0 : midnight ? (ahead ? 3200 : 2400) : 800;
  const read = Math.max(2500, String(text).trim().length * 65);
  const floor = quick ? (midnight ? 3000 : 2500) : midnight ? (ahead ? 7400 : 6600) : 4000;
  return Math.min(16000, Math.max(floor, shown + 1200 + read));
}
