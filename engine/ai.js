// Einfache Spielstrategie für Simulationen (Balancing) und Tests.
// Sie spielt regelkonform, aber nicht optimal. Keine DOM-Abhängigkeit.

import { SYM, minimalSubset, countValue, matchesSym, countNeeded, diceConds, costConds } from './dice.js';
import { indexPack, activePlayer, openTasks, remainingTasks, trophyTotal, tasksOf, activeRules, pendingChoice, SHOP_PRICES, canApply, apply as applyFn, entranceView, entranceLocs, isEntranceLoc } from './game.js';

const EXPECTED_COUNT_PER_DIE = 1.2; // grob: Erwartungswert Zählsymbol pro Grundwürfel

function taskDifficulty(conds) {
  const dc = diceConds(conds);
  const singles = dc.filter((c) => c.sym !== SYM.COUNT).length;
  return singles + countNeeded(conds) / EXPECTED_COUNT_PER_DIE / 1.6;
}

function rewardValue(card) {
  let v = card.trophy * 0.6;
  for (const e of card.reward || []) {
    if (e.type === 'gainKey' || (e.type === 'gain' && e.res === 'res_key')) v += 4 * (e.n || e.amount || 1);
    else if (e.type === 'drawItem') v += e.deck === 'item_rare' ? 1.6 : 1.2;
    else if (e.type === 'gain' && e.res === 'res_clue') v += 0.8 * e.amount;
    else if (e.type === 'gain') v += 0.5 * (e.amount || 1);
    else if (e.type === 'addDoom') v -= 1.5;
    else if (e.type === 'spawnMonster') v -= 0.8;
  }
  for (const e of card.penalty || []) {
    if (e.type === 'addDoom') v -= 0.6;
    else if (e.type === 'lose') v -= 0.3 * (e.amount || 1);
  }
  return v;
}

function availableStd(s) {
  return s.diceSet.filter((d) => d.role === 'standard' && !s.removedDice.includes(d.inst) && !(s.locks[d.inst] || []).length).length;
}

function chooseMove(s, pack, p) {
  const ix = indexPack(pack);
  const ab = ix.characters[p.characterId].ability || {};
  if (ab.type === 'healStart' && !p.perDay.ability) {
    const hurt = s.players.filter((q) => !q.eliminated).sort((a, b) => (ab.res === 'res_health' ? a.health - a.maxHealth - (b.health - b.maxHealth) : a.sanity - a.maxSanity - (b.sanity - b.maxSanity)))[0];
    const missing = ab.res === 'res_health' ? hurt.maxHealth - hurt.health : hurt.maxSanity - hurt.sanity;
    if (missing > 0) return { type: 'useAbility', target: hurt.id };
  }
  // Aufträge (§29.4) erfüllen, sobald die Trophäen reichen.
  for (const c of p.contracts || []) {
    const def = ix.monsters[c.id] && ix.monsters[c.id].contract;
    if (def && trophyTotal(p) >= def.cost && !s.boss.awake) return { type: 'contract', uid: c.uid };
  }
  const trophies = trophyTotal(p);
  const lowHealth = p.health <= 2 || p.sanity <= 2;
  const r = activeRules(s, ix);
  if ((lowHealth && (trophies >= 2 || !r.noFreeHeal)) || (trophies >= SHOP_PRICES.key && !r.shopClosed)) {
    return { type: 'move', to: homeLoc(s, ix) };
  }
  const dice = availableStd(s);
  // Verborgene Kammer (§30.3): einmal pro Zug versuchen aufzuschließen, gesperrte sonst überspringen.
  const locked = (sl) => sl.hidden && ix.adventures[sl.id].chamber && !sl.unlocked;
  const chamber = s.board.find((sl) => sl && locked(sl));
  if (chamber && !s.turn.unlockTried && dice >= 4) return { type: 'unlock', to: chamber.uid };
  let best = null;
  let bestScore = -Infinity;
  for (const slot of s.board.filter((sl) => sl && !sl.gate && !locked(sl))) {
    const card = ix.adventures[slot.id];
    const tasks = tasksOf(s, pack, slot);
    let diff = tasks.reduce((sum, t) => sum + taskDifficulty(t.conds), 0);
    for (const t of tasks) {
      for (const c of costConds(t.conds)) {
        if (c.cost === 'res_health' && p.health - c.n <= 1) diff += 50;
        if (c.cost === 'res_sanity' && p.sanity - c.n <= 1) diff += 50;
        if (c.cost === 'curse' && p.cursed) diff += 50;
      }
    }
    if (diff > dice + 1) continue;
    // Verdeckte Sturmmarken (§28.1) kosten im Schnitt etwas: leicht abwerten.
    const score = rewardValue(card) / Math.max(1, diff) - (diff > dice - 1 ? 1 : 0) - 0.15 * (slot.storms || []).length;
    if (score > bestScore) {
      bestScore = score;
      best = slot;
    }
  }
  if (!best) return { type: 'move', to: homeLoc(s, ix) };
  return { type: 'move', to: best.uid };
}

/** Eingang mit Basisfunktionen (Heilen, Laden), sonst der erste (§24). */
function homeLoc(s, ix) {
  return entranceLocs(s).find((loc) => entranceView(s, ix, loc).base) || 'base';
}

function chooseBase(s, pack, p) {
  const ix = indexPack(pack);
  const ent = entranceView(s, ix, p.location);
  if (ent && (!ent.base || ent.mandatory)) {
    // Erste Eingangsaktion, die sich gerade lohnt und bezahlbar ist; sonst nichts tun.
    for (let i = 0; i < ent.actions.length; i++) {
      const a = { type: 'base', action: 'entrance', index: i };
      if (canApply(s, pack, a)) return a;
    }
    if (!ent.base) return { type: 'base', action: 'rest' };
  }
  const r = activeRules(s, ix);
  const trophies = trophyTotal(p);
  if (trophies >= SHOP_PRICES.key && !r.shopClosed) return { type: 'base', action: 'shop', item: 'key' };
  const missH = p.maxHealth - p.health;
  const missS = p.maxSanity - p.sanity;
  if (missH + missS === 0) return { type: 'base', action: 'search' };
  if (trophies >= 4 && missH >= 2 && missS >= 2) return { type: 'base', action: 'heal', option: 'both' };
  if (trophies >= 2 && Math.max(missH, missS) >= 2) {
    return { type: 'base', action: 'heal', option: 'full', res: missH >= missS ? 'res_health' : 'res_sanity' };
  }
  if (!r.noFreeHeal) return { type: 'base', action: 'heal', option: 'free', res: missH >= missS ? 'res_health' : 'res_sanity' };
  return { type: 'base', action: 'rest' };
}

function dieUsefulness(face, tasks) {
  if (!face) return 0;
  let u = 0;
  for (const t of tasks) {
    const dc = diceConds(t.conds);
    for (const c of dc) {
      if (c.sym === SYM.COUNT) u = Math.max(u, countValue(face) * 0.9);
      else if ((c.any || [c.sym]).some((sym) => matchesSym(face, sym))) u = Math.max(u, face.sym === SYM.WILD ? 4 : 3);
    }
  }
  return u;
}

function chooseAttempt(s, pack, p) {
  const ix = indexPack(pack);
  const at = s.turn.attempt;
  if (!at.rolled) {
    // Zusatzwürfel über Gegenstände holen, wenn die Aufgabe schwer ist.
    const remaining = remainingTasks(s, pack);
    const diff = remaining.reduce((sum, t) => sum + taskDifficulty(t.conds), 0);
    const pool = at.dice.filter((d) => d.st === 'pool').length;
    if (diff > pool * 0.8 || at.target === 'boss') {
      for (const it of p.items) {
        const def = ix.items[it.id];
        if (def.use && def.use.type === 'addDie' && !(def.perDay && p.perDay[it.uid])) {
          const free = s.diceSet.some(
            (d) => d.die === def.use.die && !(s.locks[d.inst] || []).length && !s.removedDice.includes(d.inst) && !s.turn.usedBonus.includes(d.inst) && !at.dice.some((x) => x.inst === d.inst && x.st !== 'used') && !s.holds.some((h) => h.dice.some((x) => x.inst === d.inst)),
          );
          if (free) return { type: 'useItem', uid: it.uid };
        }
      }
      const ab = ix.characters[p.characterId].ability || {};
      if (ab.type === 'extraDie' && !p.perDay.ability) {
        const free = s.diceSet.some((d) => d.die === ab.die && !(s.locks[d.inst] || []).length && !s.removedDice.includes(d.inst) && !s.turn.usedBonus.includes(d.inst) && !at.dice.some((x) => x.inst === d.inst && x.st !== 'used'));
        if (free) return { type: 'useAbility' };
      }
    }
    return { type: 'roll' };
  }
  const tasks = openTasks(s, pack);
  const pool = at.dice.filter((d) => d.st === 'pool' && d.face);
  const held = s.holds.flatMap((h) => h.dice);
  const kept = at.kept;
  const all = [
    ...pool.map((d) => ({ src: 'dice', inst: d.inst, face: d.face })),
    ...kept.map((k) => ({ src: 'kept', inst: k.inst, face: k.face })),
    ...held.map((d) => ({ src: 'held', inst: d.inst, face: d.face })),
  ];
  let bestSolve = null;
  for (const t of tasks) {
    const costs = costConds(t.conds);
    if (costs.some((c) => (c.cost === 'res_health' && p.health - c.n <= 0) || (c.cost === 'res_sanity' && p.sanity - c.n <= 0))) continue;
    const idx = minimalSubset(t.conds, all.map((x) => x.face), all.map((x) => x.src !== 'dice'));
    if (!idx) continue;
    const poolUsed = idx.filter((k) => all[k].src === 'dice').length;
    if (!bestSolve || poolUsed < bestSolve.poolUsed) bestSolve = { t, idx, poolUsed };
  }
  if (bestSolve) {
    const pick = bestSolve.idx.map((k) => all[k]);
    return {
      type: 'solve',
      task: bestSolve.t.key,
      dice: pick.filter((x) => x.src === 'dice').map((x) => x.inst),
      kept: pick.filter((x) => x.src === 'kept').map((x) => x.inst),
      held: pick.filter((x) => x.src === 'held').map((x) => x.inst),
    };
  }
  const all2 = remainingTasks(s, pack);
  const scored = pool.map((d) => ({ d, u: dieUsefulness(d.face, all2) })).sort((a, b) => a.u - b.u);
  const r = activeRules(s, ix);
  // Hinweise für Neuwürfe der nutzlosen Würfel
  if (p.clues > 0 && !r.noClues) {
    const useless = scored.filter((x) => x.u < 1.5).map((x) => x.d.inst);
    if (useless.length) return { type: 'reroll', dice: useless };
  }
  const ab = ix.characters[p.characterId].ability || {};
  if ((ab.type === 'rerollDice' || ab.type === 'freeReroll') && !(ab.per === 'day' ? p.perDay.ability : at.perRoll.ability)) {
    const useless = scored.filter((x) => x.u < 1.5).slice(0, ab.n || 1).map((x) => x.d.inst);
    if (useless.length) return { type: 'useAbility', dice: useless };
  }
  const discard = scored[0].d.inst;
  const action = { type: 'fail', discard };
  const rest = scored.slice(1);
  if (at.target !== 'boss' && rest.length >= 2 && !r.noFocus) {
    const limit = ab.type === 'focusExtra' ? 2 : 1;
    const best = rest[rest.length - 1];
    if (s.turn.focusCount < limit && best.u >= 2) action.focus = best.d.inst;
  }
  return action;
}

/** Liefert eine gültige Aktion für den aktiven Spieler. */
export function chooseAction(s, pack) {
  const c = pendingChoice(s, pack);
  if (c) {
    // Offene Entscheidung: Monster auf den aktuellen (zufälligen) Platz, Ersatzfigur behalten.
    if (c.type === 'placeMonster') return { type: 'choose', slot: c.current.slot, i: c.current.i };
    if (c.type === 'placeStorm') return { type: 'choose', slot: c.current };
    if (c.type === 'loss') return { type: 'choose', res: c.res };
    if (c.type === 'pick') return { type: 'choose', index: 0 };
    return { type: 'choose', character: c.options[0] };
  }
  const p = activePlayer(s);
  if (s.turn.phase === 'clock') {
    const ix = indexPack(pack);
    const c = (p.contracts || []).find((x) => ix.monsters[x.id] && ix.monsters[x.id].contract && trophyTotal(p) >= ix.monsters[x.id].contract.cost);
    return c ? { type: 'contract', uid: c.uid } : { type: 'continueClock' };
  }
  if (s.turn.phase === 'move') return chooseMove(s, pack, p);
  if (s.turn.phase === 'action' && isEntranceLoc(p.location) && !s.turn.attempt) return chooseBase(s, pack, p);
  if (s.turn.phase === 'action' && s.turn.attempt) return chooseAttempt(s, pack, p);
  return null;
}


// ---------------------------------------------------------------- Vorschläge (ab 0.11.1)

/** Welche offene Aufgabe ist mit den Würfeln des Wurfs (plus behaltene und gesicherte) lösbar? */
function solvableTask(s, pack, p) {
  const at = s.turn.attempt;
  const faces = [
    ...at.dice.filter((d) => d.st === 'pool' && d.face).map((d) => d.face),
    ...at.kept.map((k) => k.face),
    ...s.holds.flatMap((h) => h.dice.map((d) => d.face)),
  ];
  for (const t of openTasks(s, pack)) {
    const costs = costConds(t.conds);
    if (costs.some((c) => (c.cost === 'res_health' && p.health - c.n <= 0) || (c.cost === 'res_sanity' && p.sanity - c.n <= 0))) continue;
    if (minimalSubset(t.conds, faces)) return t;
  }
  return null;
}

/**
 * Schlägt dem aktiven Spieler vor, welche Gegenstände oder welche Fähigkeit jetzt helfen (nur Vorschläge,
 * nichts wird automatisch ausgeführt). Jeder Vorschlag ist eine fertige, gültige Aktion:
 * { action, source: 'item'|'ability', uid?, reason, task?, die? }. Gründe:
 * - moreDice: vor dem Wurf einen Zusatzwürfel holen (Einweg-Gegenstände nur, wenn die Aufgabe schwer ist),
 * - solve: Seite ändern macht eine Aufgabe sofort lösbar,
 * - reroll: kostenloser Neuwurf der Würfel, die gerade nichts nützen (nur, wenn keine Aufgabe lösbar ist),
 * - monster: Monster am Ort sofort besiegen,
 * - heal: Gesundheit/Verstand ist auf 1 gefallen.
 * Vorschläge werden per Probelauf (canApply) geprüft.
 */
export function suggestUses(s, pack) {
  const at = s.turn && s.turn.attempt;
  if (!at || s.result || pendingChoice(s, pack)) return [];
  const ix = indexPack(pack);
  const p = activePlayer(s);
  const out = [];
  const add = (sug) => {
    if (out.some((o) => o.source === sug.source && o.uid === sug.uid)) return;
    if (canApply(s, pack, sug.action)) out.push(sug);
  };
  const items = p.items.map((it) => ({ it, def: ix.items[it.id] })).filter(({ it, def }) => def.use && !(def.perDay && p.perDay[it.uid]));
  const ab = ix.characters[p.characterId].ability || {};
  const abUsed = (ab.per === 'day' && p.perDay.ability) || (ab.per === 'roll' && at.perRoll.ability);
  const remaining = remainingTasks(s, pack);

  if (!at.rolled) {
    const diff = remaining.reduce((sum, t) => sum + taskDifficulty(t.conds), 0);
    const pool = at.dice.filter((d) => d.st === 'pool').length;
    const hard = at.target === 'boss' || diff > pool * 0.8;
    if (ab.type === 'extraDie' && !abUsed) add({ source: 'ability', action: { type: 'useAbility' }, reason: 'moreDice' });
    for (const { it, def } of items)
      if (def.use.type === 'addDie' && (def.perDay || hard)) add({ source: 'item', uid: it.uid, action: { type: 'useItem', uid: it.uid }, reason: 'moreDice' });
  } else {
    const pool = at.dice.filter((d) => d.st === 'pool' && d.face);
    const canSolve = !!solvableTask(s, pack, p);
    if (!canSolve) {
      // Seite ändern: probieren, ob danach eine Aufgabe lösbar ist.
      const changers = [];
      if (ab.type === 'changeFace' && !abUsed) changers.push({ source: 'ability', make: (die) => ({ type: 'useAbility', die }) });
      for (const { it, def } of items) if (def.use.type === 'changeFace') changers.push({ source: 'item', uid: it.uid, make: (die) => ({ type: 'useItem', uid: it.uid, die }) });
      for (const c of changers) {
        for (const d of pool) {
          const action = c.make(d.inst);
          if (!canApply(s, pack, action)) continue;
          const next = applyQuiet(s, pack, action);
          const t = next && next.turn.attempt && solvableTask(next, pack, activePlayer(next));
          if (t) {
            add({ source: c.source, uid: c.uid, action, reason: 'solve', task: t.key, die: d.inst, from: d.face, to: next.turn.attempt.dice.find((x) => x.inst === d.inst).face });
            break;
          }
        }
      }
      // Kostenloser Neuwurf der Würfel, die zu keiner Aufgabe passen.
      const useless = pool.map((d) => ({ d, u: dieUsefulness(d.face, remaining) })).filter((x) => x.u === 0).map((x) => x.d.inst);
      if (useless.length) {
        if ((ab.type === 'freeReroll' || ab.type === 'rerollDice') && !abUsed)
          add({ source: 'ability', action: { type: 'useAbility', dice: useless.slice(0, ab.n || 1) }, reason: 'reroll' });
        for (const { it, def } of items)
          if (def.use.type === 'freeReroll' && !(def.cost || []).length) add({ source: 'item', uid: it.uid, action: { type: 'useItem', uid: it.uid, dice: useless }, reason: 'reroll' });
      }
    }
  }
  // Monster am Ort sofort besiegen (vor und nach dem Wurf), wenn es eine offene Aufgabe stellt.
  const monTask = at.target !== 'boss' && remaining.find((t) => t.monster);
  if (monTask)
    for (const { it, def } of items)
      if (def.use.type === 'defeatMonster') add({ source: 'item', uid: it.uid, action: { type: 'useItem', uid: it.uid, monster: monTask.monster }, reason: 'monster' });
  // Heilen, wenn Gesundheit oder Verstand auf 1 steht.
  for (const { it, def } of items) {
    if (def.use.type !== 'heal' && def.use.type !== 'healFull') continue;
    const res = def.use.res;
    const low = ['res_health', 'res_sanity'].find((r) => (res === r || res === 'both') && (r === 'res_health' ? p.health <= 1 && p.maxHealth > 1 : p.sanity <= 1 && p.maxSanity > 1));
    if (low) add({ source: 'item', uid: it.uid, action: { type: 'useItem', uid: it.uid, target: p.id }, reason: 'heal', res: low });
  }
  return out;
}

function applyQuiet(s, pack, action) {
  try {
    return applyFn(s, pack, action);
  } catch {
    return null;
  }
}
