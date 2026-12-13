// Rückmeldungen ohne Spiellogik: Unterschiede zwischen zwei Zuständen,
// passende Klänge und kurze Animationen. Setting-neutral, nur abstrakte IDs.
import { trophyTotal } from '../engine/index.js';

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const PLAYER_RES = {
  res_health: (p) => Math.max(0, p.health),
  res_sanity: (p) => Math.max(0, p.sanity),
  res_clue: (p) => p.clues,
  res_victory: (p) => trophyTotal(p),
};

/**
 * Änderungen sichtbarer Werte zwischen zwei Zuständen.
 * Rückgabe: { players: { pid: { res_*: delta } }, res_doom, res_key } (nur Werte ≠ 0).
 */
export function diffState(prev, next) {
  const out = { players: {} };
  for (const p of next.players) {
    const q = prev.players.find((x) => x.id === p.id);
    // Neue Figur nach einem Verlust: keine Differenz anzeigen.
    if (!q || q.characterId !== p.characterId) continue;
    for (const [res, get] of Object.entries(PLAYER_RES)) {
      const d = get(p) - get(q);
      if (d) (out.players[p.id] ||= {})[res] = d;
    }
  }
  if (next.doom !== prev.doom) out.res_doom = next.doom - prev.doom;
  if (next.keys !== prev.keys) out.res_key = next.keys - prev.keys;
  return out;
}

/** Neu gelöste Aufgaben des laufenden Versuchs (Schlüssel). */
export function newlySolved(prev, next) {
  const a = prev.turn.attempt;
  const b = next.turn.attempt;
  if (!b || !a || a.target !== b.target) return new Set();
  return new Set(b.solved.filter((k) => !a.solved.includes(k)));
}

// Klang je Verlaufseintrag, in absteigender Wichtigkeit.
const CUE_BY_KEY = [
  ['won', 'victory'],
  ['lost', 'defeat'],
  ['awakened', 'boss'],
  ['midnight', 'midnight'],
  ['devoured', 'danger'],
  ['eliminated', 'danger'],
  ['bossAttack', 'danger'],
  ['monsterSpawned', 'monster'],
  ['adventureWon', 'success'],
  ['adventureFailed', 'failure'],
  ['terror', 'danger'],
  ['bossHit', 'solve'],
  ['monsterDefeated', 'success'],
  ['taskSolved', 'solve'],
  ['keyGained', 'key'],
  ['doom', 'doom'],
  ['event', 'event'],
  ['portalOpened', 'event'],
  ['lose', 'hurt'],
  ['loseMax', 'hurt'],
  ['itemLost', 'hurt'],
  ['dieLocked', 'hurt'],
  ['gain', 'gain'],
  ['healFull', 'gain'],
  ['itemGained', 'gain'],
  ['doomRemoved', 'gain'],
];

/** Klänge für die neuen Verlaufseinträge, höchstens `max`, ohne Doppelte. */
export function cuesFor(prev, next, max = 3) {
  return cuesForEntries(next.log.filter((e) => e.n > prev.logCount), max);
}

/** Klänge für eine Liste von Verlaufseinträgen (ab 0.11.0 je Meldung getrennt abgespielt). */
export function cuesForEntries(entries, max = 3) {
  const keys = new Set(entries.map((e) => e.key));
  if (keys.has('won')) return ['victory'];
  if (keys.has('lost')) return ['defeat'];
  const out = [];
  for (const [key, cue] of CUE_BY_KEY) {
    if (keys.has(key) && !out.includes(cue)) out.push(cue);
    if (out.length >= max) break;
  }
  // Abenteuer bestanden überdeckt den Klang der letzten gelösten Aufgabe.
  if (out.includes('success') && out.includes('solve')) out.splice(out.indexOf('solve'), 1);
  return out;
}

/** Großes Zwischenbild nach einem Versuch: 'good', 'bad' oder null. */
export function burstFor(prev, next) {
  const keys = new Set(next.log.filter((e) => e.n > prev.logCount).map((e) => e.key));
  if (keys.has('won') || keys.has('lost')) return null;
  if (keys.has('adventureWon') || keys.has('monsterDefeated')) return 'good';
  if (keys.has('adventureFailed')) return 'bad';
  return null;
}

/** Ob die Spielfläche kurz wackeln soll (schwere Ereignisse). */
export function shakeFor(prev, next) {
  return next.log.some((e) => e.n > prev.logCount && ['devoured', 'eliminated', 'awakened', 'bossAttack', 'adventureFailed', 'terror'].includes(e.key));
}

/**
 * Würfelwurf: lässt bei frisch geworfenen Würfeln zufällige Seiten durchlaufen,
 * bevor das Ergebnis stehen bleibt. `faceHtmlFor(dieId)` liefert eine zufällige Seite.
 */
export function animateRolls(root, faceHtmlFor) {
  if (reducedMotion()) return;
  const dice = [...root.querySelectorAll('.die.rolling')];
  dice.forEach((el, i) => {
    const final = el.querySelector('.face');
    if (!final) return;
    const finalHtml = final.outerHTML;
    const dieId = el.dataset.die;
    const end = performance.now() + 420 + i * 70;
    const tick = () => {
      if (!el.isConnected) return;
      const face = el.querySelector('.face');
      if (performance.now() >= end) {
        if (face) face.outerHTML = finalHtml;
        el.classList.add('landed');
        return;
      }
      if (face) face.outerHTML = faceHtmlFor(dieId);
      setTimeout(tick, 65);
    };
    tick();
  });
}
