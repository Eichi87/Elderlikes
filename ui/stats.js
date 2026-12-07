// Statistik über beendete Partien. Gespeichert lokal im Browser (localStorage), nie auf einem Server.
// Ein Eintrag enthält Namen statt nur IDs, damit die Statistik auch ohne geladenes Paket lesbar ist.

const KEY = 'elderlikes.history';
const MAX = 300;

const store = () => globalThis.localStorage;

export function loadHistory(storage = store()) {
  try {
    const list = JSON.parse(storage?.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveHistory(list, storage = store()) {
  try {
    storage?.setItem(KEY, JSON.stringify(list.slice(-MAX)));
    return true;
  } catch {
    return false;
  }
}

/** Speichert eine beendete Partie genau einmal (Kennung aus Paket und Startwert). */
export function recordGame(rec, storage = store()) {
  const list = loadHistory(storage);
  if (list.some((r) => r.id === rec.id)) return false;
  list.push(rec);
  return saveHistory(list, storage);
}

export function clearHistory(storage = store()) {
  try {
    storage?.removeItem(KEY);
  } catch {
    /* egal */
  }
}

/** Baut aus einem beendeten Spielzustand einen Statistikeintrag. */
export function gameRecord(state, pack, date = new Date()) {
  const by = (arr, id) => (arr || []).find((x) => x.id === id);
  const how = state.log.slice().reverse().find((l) => l.key === 'won');
  return {
    id: `${state.packId}:${state.seed}`,
    date: date.toISOString(),
    packId: state.packId,
    packName: pack.meta.name,
    bossId: state.boss.id,
    bossName: by(pack.bosses, state.boss.id)?.name || state.boss.id,
    result: state.result,
    how: state.result === 'won' ? (how && how.how) || 'keys' : null,
    rounds: state.round,
    keys: state.keys,
    keysNeeded: state.boss.keysNeeded,
    doom: state.doom,
    doomMax: state.boss.doomMax,
    options: { ...(state.options || {}) },
    stats: { ...(state.stats || {}) },
    players: state.players.map((p) => ({
      name: p.name || null,
      character: by(pack.characters, p.characterId)?.name || p.characterId,
      fame: p.fame || 0,
      out: !!p.eliminated,
    })),
  };
}

/** Kennzahlen für den Statistikbildschirm. */
export function summarize(list) {
  const games = list.length;
  const wins = list.filter((r) => r.result === 'won').length;
  const sum = (f) => list.reduce((a, r) => a + (f(r) || 0), 0);
  const wonGames = list.filter((r) => r.result === 'won');
  const fastestWin = wonGames.reduce((best, r) => (!best || r.rounds < best.rounds ? r : best), null);
  let streak = 0;
  for (let i = list.length - 1; i >= 0 && list[i].result === 'won'; i--) streak++;
  let bestStreak = 0;
  let run = 0;
  for (const r of list) {
    run = r.result === 'won' ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  const groups = new Map();
  for (const r of list) {
    const k = `${r.packId}|${r.bossId}`;
    const g = groups.get(k) || { packName: r.packName, bossName: r.bossName, games: 0, wins: 0, fight: 0 };
    g.games++;
    if (r.result === 'won') g.wins++;
    if (r.how === 'fight') g.fight++;
    groups.set(k, g);
  }
  const chars = new Map();
  for (const r of list) {
    for (const p of r.players || []) {
      const c = chars.get(p.character) || { name: p.character, games: 0, wins: 0 };
      c.games++;
      if (r.result === 'won') c.wins++;
      chars.set(p.character, c);
    }
  }
  return {
    games,
    wins,
    losses: games - wins,
    rate: games ? Math.round((wins / games) * 100) : 0,
    avgRounds: games ? Math.round((sum((r) => r.rounds) / games) * 10) / 10 : 0,
    fastestWin,
    streak,
    bestStreak,
    adventures: sum((r) => r.stats?.adventureWon),
    monsters: sum((r) => r.stats?.monsterDefeated),
    lost: sum((r) => r.stats?.devoured),
    undos: sum((r) => r.stats?.undos),
    byBoss: [...groups.values()].sort((a, b) => b.games - a.games),
    byCharacter: [...chars.values()].sort((a, b) => b.games - a.games || b.wins - a.wins),
    recent: list.slice(-10).reverse(),
  };
}
