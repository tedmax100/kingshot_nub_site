// Derive skill traits from description text + curated external notes.
// Output: data/kso_skill_tags.json  (run after scrape_kso_heroes.mjs)
import fs from 'node:fs';
const heroes = JSON.parse(fs.readFileSync('data/kso_heroes_merged.json'));
const ext = fs.existsSync('data/skill_notes_external.json') ? JSON.parse(fs.readFileSync('data/skill_notes_external.json')) : { overrides: {} };

const R = {
  aoe: /area of effect|area damage|nearby|surrounding|around|in a (straight )?line|fan-shaped|in its path|within range|enemies in|to enemies|shockwave|splash/i,
  frontal: /frontal|in front|ahead|fan-shaped/i,
  targets_backline: /back ?row|back ?line/i,
  prioritizes_heroes: /heroes first|enemy heroes|\(heroes first\)/i,
  random_target: /random/i,
  stun_cc: /stun|knock|disable|immobiliz|pin|confus|silence|slow|reducing.*attack speed/i,
  heal: /heal|restor|regains/i,
  shield_invuln: /invincib|invulner|immune|immunity|shield|barrier/i,
  once_per_battle: /once per battle|only (be )?triggered? once|can only activate once/i,
  hp_conditional: /(below|under|above) \d+% health|when health is/i,
  proc_chance: /\d+% chance|chance of|chance to/i,
};
const num = s => parseFloat(s);
const parseTiming = d => {
  const t = {};
  let m;
  if ((m = d.match(/every (\d+(?:\.\d+)?)s/i))) t.tick_interval_s = num(m[1]);
  if ((m = d.match(/per (\d+(?:\.\d+)?)s/i))) t.tick_interval_s ??= num(m[1]);
  const durs = [...d.matchAll(/for (\d+(?:\.\d+)?) ?s(?:econds?)?/gi)].map(x => num(x[1]));
  if (durs.length) t.durations_s = durs;
  return t;
};
const analyze = (hero, mode, s) => {
  const d = s.description;
  const tags = Object.entries(R).filter(([, r]) => r.test(d)).map(([k]) => k);
  const key = `${hero.id}:${s.name}`;
  return { mode, name: s.name, description: d, upgrades: s.upgrades, tags,
    timing: parseTiming(d), cooldown_s: null, // no public CD source exists; fill via ext overrides if ever measured
    ...(ext.overrides[key] ?? {}), source_note: ext.overrides[key] ? 'override' : 'derived' };
};
const out = heroes.map(h => {
  const skills = [];
  for (const s of h.conquest?.skills ?? []) skills.push(analyze(h, 'conquest', s));
  const g = h.exclusive_gear?.conquest_skill;
  if (g) skills.push(analyze(h, 'conquest_exclusive', g));
  return { id: h.id, name: h.name, type: h.type, generation: h.generation, rarity: h.rarity, ratings: h.ratings, skills };
});
fs.writeFileSync('data/kso_skill_tags.json', JSON.stringify(out, null, 2));
const count = k => out.flatMap(h => h.skills).filter(s => s.tags.includes(k)).length;
console.log('skills:', out.flatMap(h => h.skills).length, '| aoe', count('aoe'), '| backline', count('targets_backline'), '| heroes-first', count('prioritizes_heroes'), '| once/battle', count('once_per_battle'));
