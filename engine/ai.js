// Einfache Spielstrategie für Simulationen (Balancing) und Tests.
// Sie spielt regelkonform, aber nicht optimal. Keine DOM-Abhängigkeit.

import { SYM, minimalSubset, countValue, matchesSym, countNeeded, diceConds, costConds } from './dice.js';
import { indexPack, activePlayer, openTasks, remainingTasks, trophyTotal, tasksOf, activeRules, pendingChoice, SHOP_PRICES } from './game.js';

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
  const trophies = trophyTotal(p);
  const lowHealth = p.health <= 2 || p.sanity <= 2;
  const r = activeRules(s, ix);
  if ((lowHealth && (trophies >= 2 || !r.noFreeHeal)) || (trophies >= SHOP_PRICES.key && !r.shopClosed)) {
    return { type: 'move', to: 'base' };
  }
  const dice = availableStd(s);
  let best = null;
  let bestScore = -Infinity;
  for (const slot of s.board.filter(Boolean)) {
    const card = ix.adventures[slot.id];
    const tasks = tasksOf(s, pack, slot);
    let diff = tasks.reduce((sum, t) => sum + taskDifficulty(t.conds), 0);
    for (const t of tasks) {
      for (const c of costConds(t.conds)) {
        if (c.cost === 'res_health' && p.health - c.n <= 1) diff += 50;
        if (c.cost === 'res_sanity' && p.sanity - c.n <= 1) diff += 50;
      }
    }
    if (diff > dice + 1) continue;
    const score = rewardValue(card) / Math.max(1, diff) - (diff > dice - 1 ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = slot;
    }
  }
  if (!best) return { type: 'move', to: 'base' };
  return { type: 'move', to: best.uid };
}

function chooseBase(s, pack, p) {
  const ix = indexPack(pack);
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
    return { type: 'choose', character: c.options[0] };
  }
  const p = activePlayer(s);
  if (s.turn.phase === 'move') return chooseMove(s, pack, p);
  if (s.turn.phase === 'action' && p.location === 'base' && !s.turn.attempt) return chooseBase(s, pack, p);
  if (s.turn.phase === 'action' && s.turn.attempt) return chooseAttempt(s, pack, p);
  return null;
}

