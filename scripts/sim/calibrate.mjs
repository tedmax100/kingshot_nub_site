// Sensitivity sweep: how robust is the Conquest ranking to the parameters the game does not publish?
// Also reports Spearman correlation vs the site's editorial arena_conquest rating.
import { CFG, HEROES } from './conquest_sim.mjs';
import { scoreAll } from './score_conquest.mjs';
export const rank = a => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = Array(a.length); let i = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; } return r; };
export const spearman = (a, b) => { const ra = rank(a), rb = rank(b), n = a.length, ma = ra.reduce((x, y) => x + y) / n, mb = rb.reduce((x, y) => x + y) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (ra[i] - ma) * (rb[i] - mb); va += (ra[i] - ma) ** 2; vb += (rb[i] - mb) ** 2; } return c / Math.sqrt(va * vb); };
const site = Object.fromEntries(HEROES.map(h => [h.id, h.ratings?.arena_conquest]));
const N = 250;
const base = { dt: CFG.dt, mitK: CFG.mitK, cdMul: CFG.cdMul, widget: CFG.widget, equalStats: false, baseInterval: CFG.baseInterval, lockPinFactor: CFG.lockPinFactor };
const configs = [
  ['equal stats', { equalStats: true }], ['equal+cd x1.5', { equalStats: true, cdMul: 1.5 }], ['equal+mitK 15000', { equalStats: true, mitK: 15000 }], ['equal+no widget', { equalStats: true, widget: false }],
  ['baseline', {}], ['cd x0.6', { cdMul: 0.6 }], ['cd x1.5', { cdMul: 1.5 }], ['cd x2', { cdMul: 2 }],
  ['mitK 3000', { mitK: 3000 }], ['mitK 15000', { mitK: 15000 }], ['no widget', { widget: false }],
  ['basic 0.7s', { baseInterval: 0.7 }], ['basic 1.5s', { baseInterval: 1.5 }], ['CC pin=full', { lockPinFactor: 1 }],
];
const results = {};
for (const [name, o] of configs) {
  Object.assign(CFG, base, o);
  const s = scoreAll(N); results[name] = s;
}
const ids = Object.keys(results.baseline);
const sv = ids.map(i => site[i]);
console.log('config'.padEnd(14), 'rho(era,site)', 'rho(now,site)', 'rho(era vs baseline)');
for (const [name] of configs) {
  const era = ids.map(i => results[name][i].era), now = ids.map(i => results[name][i].now), b = ids.map(i => results.baseline[i].era);
  console.log(name.padEnd(14), spearman(era, sv).toFixed(2).padStart(10), spearman(now, sv).toFixed(2).padStart(13), spearman(era, b).toFixed(2).padStart(15));
}
