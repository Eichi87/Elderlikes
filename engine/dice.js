// Würfelsymbole und Aufgabenprüfung. Siehe docs/RULES.md, Abschnitte 3 und 6.

export const SYM = Object.freeze({
  COUNT: 'sym_a', // Zählsymbol mit Wert
  B: 'sym_b',
  C: 'sym_c',
  TERROR: 'sym_d', // löst Terroreffekte bei Fehlwurf aus
  WILD: 'sym_e', // Joker
});
export const ALL_SYMBOLS = Object.freeze(Object.values(SYM));
export const WILD_VALUE = 4;

export function countValue(face) {
  if (!face) return 0;
  if (face.sym === SYM.COUNT) return face.value || 1;
  if (face.sym === SYM.WILD) return WILD_VALUE;
  return 0;
}

export function matchesSym(face, sym) {
  if (!face) return false;
  if (face.sym === sym) return true;
  return face.sym === SYM.WILD && sym !== SYM.COUNT;
}

/** Würfelbedingungen einer Aufgabe (ohne Kosten). */
export function diceConds(conds) {
  return conds.filter((c) => !c.cost);
}

export function costConds(conds) {
  return conds.filter((c) => c.cost);
}

/** Summe, die über Zählsymbole erreicht werden muss. */
export function countNeeded(conds) {
  return diceConds(conds)
    .filter((c) => c.sym === SYM.COUNT)
    .reduce((s, c) => s + (c.n || 1), 0);
}

/**
 * Was fehlt, damit `faces` die Würfelbedingungen erfüllen (ab 0.28.1, für den Hinweis an der Aufgabe)?
 * Liefert `null`, wenn alles passt. Sonst `{ conds, together }`: `conds` sind die Bedingungen, die
 * schon allein nicht erfüllbar sind (Zählsymbol mit dem Fehlbetrag), `together` ist wahr, wenn jede
 * Bedingung einzeln passt, die Würfel aber nicht für alle zugleich reichen.
 */
export function missingConds(conds, faces) {
  if (satisfies(conds, faces)) return null;
  const dc = diceConds(conds);
  // Einzelsymbole der Reihe nach annehmen, solange sie zusammen mit den bisherigen passen.
  const ok = [];
  const missing = [];
  for (const c of dc.filter((x) => x.sym !== SYM.COUNT)) (satisfies([...ok, c], faces) ? ok : missing).push(c);
  // Zählsymbol: kleinster Fehlbetrag, mit dem es neben den passenden Einzelsymbolen reicht.
  const need = countNeeded(conds);
  if (need && !satisfies([...ok, { sym: SYM.COUNT, n: need }], faces)) {
    let k = 1;
    while (k < need && !satisfies([...ok, { sym: SYM.COUNT, n: need - k }], faces)) k++;
    missing.push({ sym: SYM.COUNT, n: k });
  }
  return { conds: missing, together: missing.length === 0 };
}

/**
 * Prüft, ob die Würfelergebnisse `faces` alle Würfelbedingungen erfüllen.
 * Einzelsymbole brauchen je einen eigenen Würfel, der Rest zählt zur Summe.
 */
export function satisfies(conds, faces) {
  const dc = diceConds(conds);
  const need = countNeeded(conds);
  const singles = dc.filter((c) => c.sym !== SYM.COUNT);
  const used = new Array(faces.length).fill(false);
  const bt = (i) => {
    if (i === singles.length) {
      let sum = 0;
      faces.forEach((f, k) => {
        if (!used[k]) sum += countValue(f);
      });
      return sum >= need;
    }
    const syms = singles[i].any || [singles[i].sym];
    for (let k = 0; k < faces.length; k++) {
      if (used[k] || !syms.some((s) => matchesSym(faces[k], s))) continue;
      used[k] = true;
      if (bt(i + 1)) return true;
      used[k] = false;
    }
    return false;
  };
  return bt(0);
}

/**
 * Sucht die kleinste Auswahl aus `faces`, die die Bedingungen erfüllt.
 * Bei Gleichstand gewinnt die Auswahl mit dem geringsten Überschuss.
 * Mit `prefer` werden markierte Würfel (gesicherte) vor frisch geworfenen verwendet.
 * Rückgabe: Indizes in `faces` oder null.
 */
export function minimalSubset(conds, faces, prefer = []) {
  // prefer[k] = true: Würfel k soll bevorzugt verwendet werden (z. B. gesicherte Würfel).
  // Sortierung: möglichst wenige nicht bevorzugte Würfel, dann möglichst wenige Würfel, dann wenig Verschwendung.
  const n = faces.length;
  if (n > 14) faces = faces.slice(0, 14);
  const need = countNeeded(conds);
  let best = null;
  let bestKey = null;
  for (let m = 1; m < 1 << faces.length; m++) {
    const idx = [];
    for (let k = 0; k < faces.length; k++) if (m & (1 << k)) idx.push(k);
    const sub = idx.map((k) => faces[k]);
    const other = idx.filter((k) => !prefer[k]).length;
    const size = idx.length;
    if (bestKey && (other > bestKey[0] || (other === bestKey[0] && size > bestKey[1]))) continue;
    if (!satisfies(conds, sub)) continue;
    const waste = sub.reduce((s, f) => s + countValue(f), 0) - need + sub.filter((f) => f.sym === SYM.WILD).length;
    const key = [other, size, waste];
    if (!bestKey || key[0] < bestKey[0] || (key[0] === bestKey[0] && (key[1] < bestKey[1] || (key[1] === bestKey[1] && key[2] < bestKey[2])))) {
      best = idx;
      bestKey = key;
    }
  }
  return best;
}
