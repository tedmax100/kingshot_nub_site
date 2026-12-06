// Monte-Carlo Conquest/Arena 5v5 battle simulator (approximation; see ASSUMPTIONS in README / CFG below).
// Library: import { simulateBattle, CFG } ; CLI is in score_conquest.mjs
import fs from 'node:fs';
import { MODEL } from './skill_model.mjs';
export const HEROES = JSON.parse(fs.readFileSync(new URL('../../data/kso_heroes_merged.json', import.meta.url)));
const last = a => (Array.isArray(a) ? a[a.length - 1] : undefined);
export const CFG = {
  dt: 0.25, maxT: 90,
  mitK: 6000,        // defense mitigation = DEF/(DEF+mitK)   (ASSUMPTION)
  baseInterval: 1.0, // basic attack every 1s at 0% attack speed (ASSUMPTION)
  cdMul: 1.0,        // multiplies every skill cooldown (ASSUMPTION sweep)
  firstCastFrac: 0.5,// first cast at cd*frac
  critMul: 1.5, widget: true, lockPinFactor: 0.5,
  equalStats: false, // true = give every hero the mean base stats of its troop type, to isolate skill-kit strength
};

// ---- load Lv5 values ----
const vals = new Map();
function skillVals(h, name) {
  const key = h.id + ':' + name; if (vals.has(key)) return vals.get(key);
  const all = [...(h.conquest?.skills ?? []), h.exclusive_gear?.conquest_skill].filter(Boolean);
  const s = all.find(x => x.name === name); let r = { p: 0, q: 0 };
  if (s) r = { p: last(s.upgrades) ?? last(s.effects?.[0]?.upgrades) ?? 0, q: last(s.secondary?.upgrades) ?? last(s.effects?.[1]?.upgrades) ?? 0 };
  vals.set(key, r); return r;
}
const res = (v, vv) => (v === 'p' ? vv.p : v === 'q' ? vv.q : v);
function resolve(obj, vv) { // deep-resolve 'p'/'q'
  if (Array.isArray(obj)) return obj.map(x => resolve(x, vv));
  if (obj && typeof obj === 'object') return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, resolve(v, vv)]));
  return res(obj, vv);
}
export function buildSkills(h, widget = CFG.widget) {
  return (MODEL[h.id] ?? []).filter(s => widget || !s.w).map(s => ({ ...resolve(s, skillVals(h, s.n)), used: false, next: 0 }));
}

// ---- RNG ----
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- fighter ----
let typeMean = null;
function statsOf(h) {
  if (!CFG.equalStats) return { atk: h.conquest.attack, def: h.conquest.defense, hp: h.conquest.health };
  if (!typeMean) { typeMean = {}; for (const t of ['Infantry', 'Cavalry', 'Archer']) { const hs = HEROES.filter(x => x.rarity === 'Mythic' && x.type === t); const m = k => hs.reduce((a, x) => a + x.conquest[k], 0) / hs.length; typeMean[t] = { atk: m('attack'), def: m('defense'), hp: m('health') }; } }
  return typeMean[h.type];
}
function mkFighter(h, side, row, R) {
  const st = statsOf(h);
  const f = { h, id: h.id, name: h.name, side, row, R, hp: st.hp, maxHp: st.hp,
    base: { atk: st.atk, def: st.def }, mods: [], skills: buildSkills(h), alive: true,
    lockUntil: 0, silenceUntil: 0, ccImmuneUntil: 0, invUntil: 0, shield: 0, shieldUntil: 0, confusedUntil: 0,
    nextBasic: 0, basicCount: 0, kills: 0, stacks: {}, dots: [], oncePending: {}, healUp: 0, markedUntil: 0 };
  for (const s of f.skills) { if (s.cd) s.next = s.cd * CFG.cdMul * CFG.firstCastFrac; if (s.mod && s.mod.team) f.teamMods = (f.teamMods ?? []).concat(s.mod); if (s.healUp) f.healUp = s.healUp / 100; }
  return f;
}
const condOK = (f, c) => !c || (c === 'hp<50' ? f.hp / f.maxHp < 0.5 : c === 'hp>50' ? f.hp / f.maxHp >= 0.5 : true);
function stat(f, B, k) {
  let sum = 0;
  for (const s of f.skills) if (s.mod && s.mod.stat === k && !s.mod.team && condOK(f, s.cond ?? s.mod.cond)) sum += s.mod.val;
  for (const a of B.fighters) if (a.alive && a.side === f.side) for (const s of a.skills) if (s.mod && s.mod.team && s.mod.stat === k) sum += s.mod.val;
  for (const m of f.mods) if (m.stat === k && m.until > B.t) sum += m.val * (m.stacks ?? 1);
  if (k === 'atk' && f.perKill) sum += Math.min(f.kills, f.perKill.max) * f.perKill.val;
  return sum / 100;
}
const eAtk = (f, B) => f.base.atk * (1 + stat(f, B, 'atk'));
const eDef = (f, B) => f.base.def * (1 + stat(f, B, 'def'));
const asBonus = (f, B) => Math.max(-0.9, stat(f, B, 'as'));
const alive = (B, side, row) => B.fighters.filter(x => x.alive && x.side === side && (row === undefined || x.row === row));

function pickTargets(f, B, sk) {
  const foes = alive(B, 1 - f.side); if (!foes.length) return [];
  let t;
  const pick = sk.pick ?? 'near';
  if (pick === 'rand') t = foes[Math.floor(f.R() * foes.length)];
  else if (pick === 'back') { const b = foes.filter(x => x.row === 1); t = (b.length ? b : foes)[Math.floor(f.R() * (b.length || foes.length))]; }
  else { const fr = foes.filter(x => x.row === 0); const pool = fr.length ? fr : foes; t = pool[0]; }
  const area = sk.area ?? 'single';
  if (area === 'all') return foes;
  if (area === 'row') return foes.filter(x => x.row === t.row);
  return [t];
}

function dealDamage(src, tgt, coefPct, B, o = {}) {
  if (!tgt.alive || coefPct <= 0) return 0;
  if (tgt.invUntil > B.t) return 0;
  if (!o.noDodge) { const d = stat(tgt, B, 'dodge'); if (d > 0 && src.R() < d) return 0; }
  let dmg = eAtk(src, B) * coefPct / 100 * (1 + stat(src, B, 'dmgUp'));
  const crit = stat(src, B, 'crit') + (src.critBonus ?? 0); if (crit > 0 && src.R() < crit) dmg *= CFG.critMul;
  if (o.double) dmg *= 2;
  const vuln = Math.max(0, ...tgt.mods.filter(m => m.stat === 'vuln' && m.until > B.t).map(m => m.val)) / 100;
  let dr = stat(tgt, B, 'dr');
  const inc = tgt.skills.find(s => s.incoming); if (inc && tgt.R() * 100 < inc.incoming.chance) dr += inc.incoming.dr / 100;
  dr = Math.min(0.9, dr);
  const d = eDef(tgt, B); dmg *= (1 + vuln) * (1 - dr) * (1 - d / (d + CFG.mitK));
  if (tgt.shield > 0 && tgt.shieldUntil > B.t) { const ab = Math.min(tgt.shield, dmg); tgt.shield -= ab; dmg -= ab; }
  tgt.hp -= dmg;
  const ls = src.lifesteal && src.lifestealUntil > B.t ? src.lifesteal : 0; if (ls) src.hp = Math.min(src.maxHp, src.hp + dmg * ls);
  if (tgt.hp <= 0 && tgt.alive) {
    tgt.alive = false; src.kills++;
    const od = tgt.skills.find(s => s.onDeath); if (od) for (const e of alive(B, src.side)) dealDamage(tgt, e, od.onDeath.coef, B, { noDodge: 1, ignoreDead: 1 });
  }
  const oh = tgt.skills.find(s => s.onHit); if (oh && tgt.alive && tgt.R() * 100 < oh.onHit.chance) {
    for (const [k, v] of Object.entries(oh.onHit.self)) if (k !== 'dur') { const ex = tgt.mods.find(m => m.tag === oh.n + k && m.until > B.t); if (ex) { ex.until = B.t + oh.onHit.self.dur; ex.stacks = Math.min(oh.onHit.stack, (ex.stacks ?? 1) + 1); } else tgt.mods.push({ stat: k, val: v, until: B.t + oh.onHit.self.dur, tag: oh.n + k, stacks: 1 }); }
  }
  return dmg;
}
function applyCC(src, tgt, kind, sec, B) {
  if (!tgt.alive || sec <= 0) return;
  if (kind === 'silence') { if (tgt.ccImmuneUntil <= B.t) tgt.silenceUntil = Math.max(tgt.silenceUntil, B.t + sec); return; }
  if (tgt.ccImmuneUntil > B.t || tgt.invUntil > B.t) return;
  if (kind === 'confuse') { tgt.confusedUntil = Math.max(tgt.confusedUntil, B.t + sec); return; }
  const d = (kind === 'pin' || kind === 'immobilize') ? sec * CFG.lockPinFactor : sec;
  tgt.lockUntil = Math.max(tgt.lockUntil, B.t + d);
}
function heal(f, amt, B) { f.hp = Math.min(f.maxHp, f.hp + amt * (1 + f.healUp)); }

function cast(f, sk, B) {
  const sv = (k) => sk[k];
  const targets = (sk.coef || sk.cc || sk.vuln || sk.asDown || sk.atkDown || sk.dot) ? pickTargets(f, B, sk) : [];
  let double = false;
  if (sk.coef) {
    const hits = sk.hits ?? 1; let coef = sk.coef;
    if (sk.rollMul) coef *= sk.rollMul[0] + f.R() * (sk.rollMul[1] - sk.rollMul[0]);
    if (sk.doubleChance && f.R() * 100 < sk.doubleChance) double = true;
    for (let i = 0; i < hits; i++) {
      const ts = sk.pick === 'rand' && hits > 1 ? pickTargets(f, B, { ...sk, area: sk.area }) : targets;
      for (const t of ts) {
        if (sk.chance !== undefined && f.R() * 100 >= sk.chance) { if (sk.elseHealTarget) heal(t, eAtk(f, B) * sk.elseHealTarget / 100, B); continue; }
        dealDamage(f, t, coef, B, { double });
      }
    }
  }
  for (const t of targets) {
    if (sk.cc && (sk.cc[2] === undefined || f.R() * 100 < sk.cc[2])) applyCC(f, t, sk.cc[0], sk.cc[1], B);
    if (sk.vuln) t.mods.push({ stat: 'vuln', val: sk.vuln[0], until: B.t + sk.vuln[1] });
    if (sk.asDown) t.mods.push({ stat: 'as', val: -sk.asDown[0], until: B.t + sk.asDown[1] });
    if (sk.atkDown) t.mods.push({ stat: 'atk', val: -sk.atkDown[0], until: B.t + sk.atkDown[1] });
    if (sk.dot) f.dots.push({ tgt: t, coef: sk.dot.coef, every: sk.dot.every, until: B.t + sk.dot.dur, next: B.t + sk.dot.every });
  }
  if (sk.asDownAll) for (const t of alive(B, 1 - f.side)) t.mods.push({ stat: 'as', val: -sk.asDownAll[0], until: B.t + sk.asDownAll[1] });
  if (sk.self) { for (const [k, v] of Object.entries(sk.self)) if (k !== 'dur') f.mods.push({ stat: k, val: v, until: B.t + sk.self.dur }); }
  if (sk.team) { for (const a of alive(B, f.side)) for (const [k, v] of Object.entries(sk.team)) if (k !== 'dur') a.mods.push({ stat: k, val: v, until: B.t + sk.team.dur }); }
  if (sk.inv) f.invUntil = B.t + sk.inv;
  if (sk.ccImmune) f.ccImmuneUntil = B.t + sk.ccImmune + (sk.n === 'Ambrosia' ? (f.skills.find(s => s.extendDur)?.extendDur ?? 0) : 0);
  if (sk.n === 'Ambrosia') { const sb = f.skills.find(s => s.lifestealDuring); if (sb) { f.lifesteal = sb.pct / 100; f.lifestealUntil = B.t + 4 + sb.extendDur; } }
  if (sk.cleanse) { f.lockUntil = 0; for (const a of alive(B, f.side)) { a.lockUntil = 0; a.confusedUntil = 0; a.silenceUntil = 0; a.mods = a.mods.filter(m => !(m.val < 0)); a.ccImmuneUntil = Math.max(a.ccImmuneUntil, B.t + (sk.ccImmune ?? 0)); } }
  if (sk.shield) { f.shield = sk.shield.coef ? eAtk(f, B) * sk.shield.coef / 100 * (1 + (f.shieldUp ?? 0)) : f.maxHp * sk.shield.pctMax / 100; f.shieldUntil = B.t + sk.shield.dur; }
  if (sk.heal) {
    const h = sk.heal; let amt = h.coef ? eAtk(f, B) * h.coef / 100 : f.maxHp * h.pct / 100;
    if (h.rollMul) amt *= h.rollMul[0] + f.R() * (h.rollMul[1] - h.rollMul[0]);
    if (h.who === 'all') for (const a of alive(B, f.side)) heal(a, amt, B);
    else if (h.who === 'self') heal(f, amt, B);
    else { const a = alive(B, f.side).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]; if (a) heal(a, amt, B); }
  }
  // triggered extras
  for (const o of f.skills) {
    if (o.afterSkill === sk.n) { if (o.team) for (const a of alive(B, f.side)) for (const [k, v] of Object.entries(o.team)) if (k !== 'dur') a.mods.push({ stat: k, val: v, until: B.t + o.team.dur }); if (o.self) for (const [k, v] of Object.entries(o.self)) if (k !== 'dur') f.mods.push({ stat: k, val: v, until: B.t + o.self.dur }); if (o.regen) f.regen = { coef: o.regen.coef, until: B.t + o.regen.dur, next: B.t + 1 }; }
    if (o.onCast) { const t = pickTargets(f, B, o.onCast)[0]; if (t) dealDamage(f, t, o.onCast.coef, B); }
    if (o.ccOnSkill && o.ccOnSkill.skill === sk.n && f.R() * 100 < o.ccOnSkill.chance) for (const t of targets) applyCC(f, t, 'stun', o.ccOnSkill.sec, B);
  }
}

function stepFighter(f, B) {
  if (!f.alive) return;
  // dots
  f.dots = f.dots.filter(d => d.until > B.t);
  for (const d of f.dots) while (d.next <= B.t && d.next <= d.until) { dealDamage(f, d.tgt, d.coef, B, { noDodge: 1 }); d.next += d.every; }
  if (f.regen && f.regen.until > B.t && f.regen.next <= B.t) { heal(f, eAtk(f, B) * f.regen.coef / 100, B); f.regen.next += 1; }
  // once-conditional heals / afterOnce
  for (const s of f.skills) if (s.once && s.cond && !s.used && condOK(f, s.cond) && s.heal) { s.used = true; heal(f, f.maxHp * s.heal.pct / 100, B); const wid = f.skills.find(x => x.onceDef); if (wid) f.mods.push({ stat: 'def', val: wid.onceDef, until: 1e9 }); const ao = f.skills.find(x => x.afterOnce); if (ao) f.mods.push({ stat: 'atk', val: ao.afterOnce.atk, until: 1e9 }); }
  if (B.t < f.lockUntil) return;
  // skills
  if (f.silenceUntil <= B.t) for (const s of f.skills) {
    if (!s.cd || s.next > B.t) continue;
    cast(f, s, B); s.next = B.t + s.cd * CFG.cdMul; break; // one skill per tick
  }
  if (B.t >= f.nextBasic) {
    const iv = CFG.baseInterval / (1 + asBonus(f, B));
    f.nextBasic = B.t + iv; f.basicCount++;
    let tgts;
    if (f.confusedUntil > B.t) { const all = alive(B, 0).concat(alive(B, 1)).filter(x => x !== f); tgts = all.length ? [all[Math.floor(f.R() * all.length)]] : []; }
    else tgts = pickTargets(f, B, { area: 'single' });
    const t = tgts[0]; if (!t) return;
    dealDamage(f, t, 100, B);
    for (const s of f.skills) {
      if (s.onBasic && (s.onBasic.chance === undefined || f.R() * 100 < s.onBasic.chance)) { const c = s.onBasic.coefSelf ?? s.onBasic.coef; for (const x of pickTargets(f, B, s.onBasic)) dealDamage(f, x, c, B); }
      if (s.every && f.basicCount % s.every.k === 0) applyCC(f, t, s.every.cc[0], s.every.cc[1], B);
      if (s.ccOnBasic && f.R() * 100 < s.ccOnBasic.chance) applyCC(f, t, s.ccOnBasic.kind, s.ccOnBasic.sec, B);
      if (s.onBasicHeal) { const a = alive(B, f.side).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]; if (a) heal(a, eAtk(f, B) * s.onBasicHeal.coef / 100, B); }
    }
  }
}

// team: array of 5 hero objects; first 2 (after sorting) go to the front row
export function layout(team) {
  const rank = h => (h.type === 'Infantry' ? 0 : h.type === 'Cavalry' ? 1 : 2) * 1e6 - h.conquest.health;
  return [...team].sort((a, b) => rank(a) - rank(b));
}
export function simulateBattle(teamA, teamB, R) {
  const B = { t: 0, fighters: [] };
  [teamA, teamB].forEach((team, side) => layout(team).forEach((h, i) => { const f = mkFighter(h, side, i < 2 ? 0 : 1, R); B.fighters.push(f); }));
  for (const f of B.fighters) { for (const s of f.skills) { if (s.shieldUp) f.shieldUp = s.shieldUp / 100; if (s.perKill) f.perKill = s.perKill; if (s.critBonus) f.critBonus = s.critBonus / 100; } }
  for (const f of B.fighters) { const bs = f.skills.find(s => s.enemyAtkDown); if (bs) for (const e of B.fighters) if (e.side !== f.side) e.mods.push({ stat: 'atk', val: -bs.enemyAtkDown, until: 1e9 }); }
  while (B.t < CFG.maxT) {
    B.t += CFG.dt;
    for (const f of B.fighters) stepFighter(f, B);
    if (!alive(B, 0).length || !alive(B, 1).length) break;
  }
  const hpFrac = s => B.fighters.filter(f => f.side === s).reduce((a, f) => a + Math.max(0, f.hp) / f.maxHp, 0);
  const a = alive(B, 0).length, b = alive(B, 1).length;
  if (a !== b) return a > b ? 1 : 0;
  const ha = hpFrac(0), hb = hpFrac(1); return ha === hb ? 0.5 : ha > hb ? 1 : 0;
}
