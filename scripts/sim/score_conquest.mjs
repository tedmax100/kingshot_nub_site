// Score every Mythic hero for Conquest/Arena by Monte-Carlo: win rate of random 5-hero teams containing the hero
// vs random teams, both drawn from heroes released up to the hero's own generation ("relative to its era").
// Usage: node scripts/sim/score_conquest.mjs [--n 400] [--cd 1] [--nowidget] [--json out.json]
import fs from 'node:fs';
import { HEROES, CFG, simulateBattle, rng } from './conquest_sim.mjs';
import { MODEL } from './skill_model.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : (typeof d === 'boolean' ? true : process.argv[i + 1]); };
const N = +arg('--n', 400); CFG.cdMul = +arg('--cd', 1); if (process.argv.includes('--nowidget')) CFG.widget = false;
const pool = HEROES.filter(h => h.rarity === 'Mythic' && MODEL[h.id]);
export function scoreAll(n = N, seed = 12345) {
  const out = {};
  const run = (hero, poolArr, R) => {
    const others = poolArr.filter(h => h !== hero); let w = 0;
    for (let i = 0; i < n; i++) {
      const mine = [hero, ...[...others].sort(() => R() - 0.5).slice(0, 4)];
      const opp = [...poolArr].sort(() => R() - 0.5).slice(0, 5);
      w += simulateBattle(mine, opp, R);
    }
    return w / n;
  };
  for (const hero of pool) {
    const R = rng(seed + hero.generation * 977 + hero.id.length * 31);
    const era = pool.filter(h => h.generation <= Math.max(hero.generation, 3)); // >= 11 heroes so a 5-man team exists
    out[hero.id] = { name: hero.name, gen: hero.generation, era: run(hero, era, R), now: run(hero, pool, R) };
  }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const s = scoreAll();
  const rows = Object.entries(s).sort((a, b) => b[1].era - a[1].era);
  const site = Object.fromEntries(HEROES.map(h => [h.id, h.ratings?.arena_conquest]));
  console.log(`N=${N} cdMul=${CFG.cdMul} widget=${CFG.widget}`);
  for (const [id, r] of rows) console.log(`${r.name.padEnd(10)} G${r.gen}  era ${(r.era * 100).toFixed(1).padStart(5)}%  now ${(r.now * 100).toFixed(1).padStart(5)}%   site arena ${site[id]}`);
  const j = arg('--json', null); if (j) fs.writeFileSync(j, JSON.stringify(s, null, 2));
}
