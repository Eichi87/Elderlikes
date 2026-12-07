#!/usr/bin/env node
// Balancing: simuliert viele Partien mit festen Seeds und der eingebauten Spiel-KI.
// Nutzung: node tools/simulate.mjs [paketordner] [partien pro Konfiguration] [startseed]
import { resolve } from 'node:path';
import { loadPackDir } from './lib/node-pack.mjs';
import { createGame, apply, chooseAction } from '../engine/index.js';

export function simulate(pack, { bossId, players, games, seed = 1, maxSteps = 6000 }) {
  const out = { games, won: 0, lost: 0, wonKeys: 0, wonFight: 0, awakened: 0, stuck: 0, rounds: 0 };
  for (let g = 0; g < games; g++) {
    let s = createGame(pack, { seed: seed + g, bossId, characters: new Array(players).fill(null) });
    let steps = 0;
    while (!s.result && steps < maxSteps) {
      s = apply(s, pack, chooseAction(s, pack));
      steps++;
    }
    if (!s.result) out.stuck++;
    else out[s.result]++;
    if (s.boss.awake) out.awakened++;
    const how = s.log.findLast((l) => l.key === 'won');
    if (s.result === 'won') out[how && how.how === 'fight' ? 'wonFight' : 'wonKeys']++;
    out.rounds += s.round;
  }
  out.winRate = out.won / games;
  out.avgRounds = out.rounds / games;
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = resolve(process.argv[2] || 'packs/kingsport');
  const games = Number(process.argv[3] || 200);
  const seed = Number(process.argv[4] || 1);
  const { pack, errors } = await loadPackDir(dir);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`Paket ${pack.meta.id} ${pack.meta.version}, ${games} Partien je Konfiguration, Seeds ${seed}–${seed + games - 1}`);
  console.log('Gegner'.padEnd(14) + 'Figuren  Sieg   (Zeichen/Kampf)  Erwacht  Ø Runden');
  for (const b of pack.bosses) {
    for (const players of [1, 2, 3, 4].filter((n) => n <= pack.characters.length)) {
      const r = simulate(pack, { bossId: b.id, players, games, seed });
      console.log(
        `${b.id.padEnd(14)}${String(players).padStart(7)}  ${(r.winRate * 100).toFixed(0).padStart(3)} %  (${String(r.wonKeys).padStart(3)}/${String(r.wonFight).padStart(3)})       ${String(r.awakened).padStart(4)}   ${r.avgRounds.toFixed(1).padStart(7)}${r.stuck ? `  hängend: ${r.stuck}` : ''}`,
      );
    }
  }
}
