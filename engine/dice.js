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

function popcount(x) {
  let c = 0;
  while (x) {
    c += x & 1;
    x >>>= 1;
  }
  return c;
}

/**
 * Sucht die kleinste Auswahl aus `faces`, die die Bedingungen erfüllt.
 * Bei Gleichstand gewinnt die Auswahl mit dem geringsten Überschuss.
 * Rückgabe: Indizes in `faces` oder null.
 */
export function minimalSubset(conds, faces) {
  const n = faces.length;
  if (n > 14) faces = faces.slice(0, 14);
  const need = countNeeded(conds);
  let best = null;
  let bestSize = Infinity;
  let bestWaste = Infinity;
  const masks = [];
  for (let m = 1; m < 1 << faces.length; m++) masks.push(m);
  masks.sort((a, b) => popcount(a) - popcount(b));
  for (const m of masks) {
    const size = popcount(m);
    if (size > bestSize) break;
    const idx = [];
    for (let k = 0; k < faces.length; k++) if (m & (1 << k)) idx.push(k);
    const sub = idx.map((k) => faces[k]);
    if (!satisfies(conds, sub)) continue;
    const waste = sub.reduce((s, f) => s + countValue(f), 0) - need + sub.filter((f) => f.sym === SYM.WILD).length;
    if (size < bestSize || waste < bestWaste) {
      best = idx;
      bestSize = size;
      bestWaste = waste;
    }
  }
  return best;
}
