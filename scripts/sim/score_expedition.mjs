// Expedition (rally / garrison / bear) scoring. Expedition combat is a troop-vs-troop round simulation where hero skills
// act as stat multipliers, so an analytic expected-multiplier model is used instead of Monte-Carlo.
// Rules used (from kingshotoptimizer's combat guide): standard buffs of the same kind add; different kinds multiply.
// ASSUMPTIONS: troop mix per mode, proc uptime, base-stat anchor S0. All are CFG fields below.
import fs from 'node:fs';
const H = JSON.parse(fs.readFileSync(new URL('../../data/kso_heroes_merged.json', import.meta.url)));
export const CFG = {
  S0: 800,                                   // pre-existing % troop stat bonus the hero's own % is added to (research, gear...)
  comp: { bear: { Infantry: .10, Cavalry: .10, Archer: .80 }, pvp: { Infantry: .5, Cavalry: .2, Archer: .3 }, garrison: { Infantry: .6, Cavalry: .3, Archer: .1 } },
  enemy: { bear: { Infantry: 1, Cavalry: 0, Archer: 0 }, pvp: { Infantry: .5, Cavalry: .2, Archer: .3 }, garrison: { Infantry: .5, Cavalry: .2, Archer: .3 } },
  turnsPerAttackRound: 1.5, annihilationUptime: 0.5, garrisonDefWeight: 0.7,
};
const last = a => (Array.isArray(a) ? a[a.length - 1] : undefined);
const FAMILY = { attack_up: 'atk', lethality_up: 'leth', damage_up: 'dmg', extra_damage_up: 'xdmg', bonus_damage: 'xdmg', extra_attack_damage: 'xdmg',
  enemy_damage_taken_up: 'vuln', damage_taken_up: 'vuln', defense_down: 'edef', skill_damage_up: 'skill', dot_damage: 'dot' }; // NOTE: enemy lethality/attack/damage DOWN are defensive only (see DEF_FAMILY)
const DEF_FAMILY = { health_up: 'hp', defense_up: 'def', damage_taken_down: 'dtd', enemy_damage_down: 'edd', enemy_attack_down: 'ead', enemy_lethality_down: 'elt', lethality_down: 'elt', dodge_up: 'dodge' };
const share = (targets, comp, enemy) => {
  if (!targets?.length || targets.includes('all') || targets.includes('enemy_all') || targets.includes('enemy_squad')) return 1;
  let s = 0;
  for (const t of targets) { const m = /^enemy_(\w+)$/.exec(t); if (m) s += enemy[cap(m[1])] ?? 0; else s += comp[cap(t)] ?? 0; }
  return Math.min(1, s);
};
const cap = s => s[0].toUpperCase() + s.slice(1);
function uptime(sk, e) {
  const t = sk.trigger ?? {}; const dsc = sk.description ?? '';
  if (t.type === 'passive' || t.type === 'passive_global' || !t.type) return 1;
  if (t.type === 'on_attack') return /terrif/i.test(dsc) ? CFG.annihilationUptime : 1; // only Terror-conditional skills depend on a proc
  if (t.type === 'proc') { const ch = last(e.proc_chance_upgrades) ?? (/(\d+)% chance/.exec(dsc)?.[1]); return ch ? +ch / 100 : 0.4; }
  if (t.type === 'periodic') {
    if (t.every_turns) return Math.min(1, (t.duration_turns ?? 1) / t.every_turns);
    if (t.every_attacks) return Math.min(1, t.duration_turns ? t.duration_turns * CFG.turnsPerAttackRound / t.every_attacks : 1 / t.every_attacks);
  }
  return 1;
}
function collect(skills, ctx, mode) {
  const comp = CFG.comp[mode], enemy = CFG.enemy[mode], off = {}, def = {};
  for (const sk of skills) for (const e of sk.effects ?? []) {
    const c = e.context; if (c === 'defender_only' && ctx !== 'garrison') continue; if ((c === 'rally_only' || c === 'rally_initiator') && ctx !== 'rally') continue;
    const v = (e.value_fixed ?? last(e.upgrades)); if (v === undefined) continue;
    const val = v / 100 * share(e.targets, comp, enemy) * uptime(sk, e);
    const of = FAMILY[e.type], df = DEF_FAMILY[e.type];
    if (of) off[of] = (off[of] ?? 0) + val;
    if (df) def[df] = (def[df] ?? 0) + val;
  }
  return { off, def };
}
const mOff = o => Object.values(o).reduce((a, v) => a * (1 + v), 1);
const mDef = d => (1 + (d.hp ?? 0)) * (1 + (d.def ?? 0)) / ((1 - (d.dtd ?? 0)) * (1 - (d.edd ?? 0)) * (1 - (d.ead ?? 0)) * (1 - (d.elt ?? 0)) * (1 - Math.min(0.9, d.dodge ?? 0)));
function statTerm(h, mode) { const sh = CFG.comp[mode][h.type] ?? 0; return (CFG.S0 + sh * (last(h.expedition_stats) ?? 0)) / CFG.S0; }
export function scoreHero(h) {
  const all = [...(h.expedition_skills ?? []), ...(h.exclusive_gear?.expedition_skill ? [h.exclusive_gear.expedition_skill] : [])];
  const core = h.expedition_skills ?? [], first = core.slice(0, 1);
  const R = {};
  { const { off } = collect(all, 'rally', 'bear'); R.bear_lead = mOff(off) * statTerm(h, 'bear'); }
  { const { off } = collect(first, 'joiner', 'bear'); R.bear_joiner = mOff(off); }
  { const { off } = collect(all, 'rally', 'pvp'); R.pvp_rally_lead = mOff(off) * statTerm(h, 'pvp'); }
  { const { off, def } = collect(all, 'garrison', 'garrison'); R.pvp_garrison_lead = Math.pow(mDef(def) * statTerm(h, 'garrison'), CFG.garrisonDefWeight) * Math.pow(mOff(off) * statTerm(h, 'garrison'), 1 - CFG.garrisonDefWeight); }
  { const c = collect(first, 'joiner', 'pvp'); R.pvp_joiner = Math.max(mOff(c.off), mDef(c.def)); }
  return R;
}
// Score a whole 3-hero march (skills of all three combined: same kind adds, different kinds multiply).
// role: 'bear' (rally leader, Bear Hunt) | 'pvp_rally' | 'garrison'
export function scoreTrio(heroes, role = 'bear') {
  const mode = role === 'bear' ? 'bear' : role === 'garrison' ? 'garrison' : 'pvp';
  const ctx = role === 'garrison' ? 'garrison' : 'rally';
  const skills = heroes.flatMap(h => [...(h.expedition_skills ?? []), ...(h.exclusive_gear?.expedition_skill ? [h.exclusive_gear.expedition_skill] : [])]);
  const { off, def } = collect(skills, ctx, mode);
  const stat = heroes.reduce((a, h) => a + (CFG.comp[mode][h.type] ?? 0) * (last(h.expedition_stats) ?? 0), 0);
  const st = (CFG.S0 + stat) / CFG.S0;
  return role === 'garrison' ? Math.pow(mDef(def) * st, CFG.garrisonDefWeight) * Math.pow(mOff(off) * st, 1 - CFG.garrisonDefWeight) : mOff(off) * st;
}
export function scoreAll() { return Object.fromEntries(H.map(h => [h.id, { name: h.name, gen: h.generation, rarity: h.rarity, ...scoreHero(h) }])); }
if (import.meta.url === `file://${process.argv[1]}`) {
  const S = scoreAll(); const roles = ['bear_lead', 'bear_joiner', 'pvp_rally_lead', 'pvp_garrison_lead', 'pvp_joiner'];
  const rank = a => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = Array(a.length); let i = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const sp = (a, b) => { const ra = rank(a), rb = rank(b), n = a.length, m = (n - 1) / 2; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (ra[i] - m) * (rb[i] - m); va += (ra[i] - m) ** 2; vb += (rb[i] - m) ** 2; } return c / Math.sqrt(va * vb); };
  console.log('Spearman vs site editorial rating (all 37 heroes):');
  for (const r of roles) { const ids = Object.keys(S); console.log(' ', r.padEnd(20), sp(ids.map(i => S[i][r]), ids.map(i => H.find(h => h.id === i).ratings[r])).toFixed(2)); }
  for (const r of ['bear_lead', 'pvp_garrison_lead']) { console.log('\nTop 10 by', r); Object.values(S).sort((a, b) => b[r] - a[r]).slice(0, 10).forEach(x => console.log('  ', x.name.padEnd(10), 'G' + x.gen, x[r].toFixed(2), ' site', H.find(h => h.name === x.name).ratings[r])); }
}
