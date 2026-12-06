// Writes data/sim_scores.json: Expedition (analytic) + Conquest (Monte-Carlo) scores per hero, plus the site's editorial rating.
// Usage: node scripts/sim/run_all.mjs [--n 300]
import fs from 'node:fs';
import { scoreAll as exp } from './score_expedition.mjs';
import { scoreAll as con } from './score_conquest.mjs';
import { HEROES } from './conquest_sim.mjs';
const n = +(process.argv[process.argv.indexOf('--n') + 1] || 300);
const E = exp(), C = con(n);
const out = {};
for (const h of HEROES) out[h.id] = { name: h.name, gen: h.generation, rarity: h.rarity,
  expedition: Object.fromEntries(['bear_lead', 'bear_joiner', 'pvp_rally_lead', 'pvp_garrison_lead', 'pvp_joiner'].map(r => [r, +E[h.id][r].toFixed(3)])),
  conquest: C[h.id] ? { win_era: +C[h.id].era.toFixed(3), win_now: +C[h.id].now.toFixed(3) } : null,
  site_rating: h.ratings };
fs.writeFileSync(new URL('../../data/sim_scores.json', import.meta.url), JSON.stringify(out, null, 2));
console.log('wrote data/sim_scores.json for', Object.keys(out).length, 'heroes');
