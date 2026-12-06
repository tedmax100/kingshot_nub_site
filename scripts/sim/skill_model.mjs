// Machine-readable Conquest (Arena) skill model for every Mythic hero, hand-encoded from the skill text.
// Numbers: 'p' = Lv5 primary value from data (percent), 'q' = Lv5 secondary value. Everything else is a literal.
// ASSUMPTIONS (not published by the game): cd (seconds), duration of unlisted buffs, escorts ignored.
// Fields: n=name  w=widget skill  cd=cooldown s  coef=% ATK per hit  hits  area: single|row|all  pick: near|rand|back|lowhp
//   cc:[kind,sec,chance]  vuln:[pct,sec]  asDown:[pct,sec]  atkDown:[pct,sec]  self/team:{stat:val,dur}  heal:{coef,who}
//   inv:sec  shield:{coef,dur}  dot:{coef,every,dur}  mod:{stat,val,cond}  onBasic:{coef,area,pick,chance}  every:{k,cc}
export const MODEL = {
  jabel: [
    { n: 'Gallant Throw', cd: 10, coef: 'p', area: 'row', cc: ['pin', 1.5] },
    { n: 'Brave the Storm', cd: 6, coef: 'p', area: 'single' },
    { n: 'Persistence', mod: { stat: 'as', val: 'p', cond: 'hp<50' } },
    { n: 'Crimson Spirit', w: 1, mod: { stat: 'dmgUp', val: 'p' } } ],
  saul: [
    { n: 'Rapid Fire', cd: 8, coef: 'p', hits: 3, area: 'single', cc: ['stun', 2] },
    { n: 'Final Prayer', mod: { stat: 'def', val: 'p', cond: 'hp<50' } },
    { n: 'Superior Techniques', mod: { stat: 'as', val: 'p' } },
    { n: 'Fearless Advance', w: 1, mod: { stat: 'atk', val: 'p' } } ],
  helga: [
    { n: 'Antler Assault', cd: 10, coef: 'p', area: 'row', cc: ['stun', 1] },
    { n: 'Spear Charge', cd: 6, coef: 'p', area: 'single' },
    { n: 'Fury', onHit: { chance: 10, self: { atk: 'p', dur: 3 }, stack: 5 } },
    { n: 'Valiant Fury', w: 1, mod: { stat: 'dmgUp', val: 'p' } } ],
  amadeus: [
    { n: 'Combo Slash', cd: 10, coef: 'p', hits: 3, area: 'row' },
    { n: 'Arcane Swordship', onBasic: { coef: 'p', area: 'row' } },
    { n: 'Onslaught', mod: { stat: 'atk', val: 'p', cond: 'hp>50' } },
    { n: 'Double Parry', w: 1, mod: { stat: 'dr', val: 'p' } } ],
  zoe: [
    { n: 'Shield Strike', cd: 8, dot: { coef: 'p', every: 0.5, dur: 2 }, area: 'single', vuln: ['q', 2] },
    { n: 'Agony Rush', heal: { pct: 'p', who: 'self' }, cond: 'hp<50', once: 1 },
    { n: 'Holy Might', mod: { stat: 'as', val: 'p', team: 1 } },
    { n: 'Death Or Glory', w: 1, afterOnce: { atk: 'p' } } ],
  hilde: [
    { n: 'Rejuvenating Plea', cd: 12, heal: { coef: 'p', who: 'all' } },
    { n: 'Redeemer', cd: 8, heal: { coef: 'p', who: 'lowhp' } },
    { n: 'Intimidation', cd: 8, coef: 'p', area: 'single', cc: ['disable', 1] },
    { n: 'Holy Invocation', w: 1, healUp: 'p' } ],
  marlin: [
    { n: 'Tidal Rush', cd: 10, coef: 'p', area: 'row', cc: ['immobilize', 1.5] },
    { n: 'Fermented Blow', cd: 6, coef: 'p', area: 'row' },
    { n: 'Lucky Hit', every: { k: 5, cc: ['stun', 0.5] } },
    { n: 'Servant of Wine', w: 1, onBasicHeal: { coef: 'p' } } ],
  eric: [
    { n: 'Ground Shock', cd: 8, coef: 'p', area: 'single', asDown: [50, 4] },
    { n: 'Veterancy', onHit: { chance: 30, self: { def: 12, dur: 2 }, stack: 5 } },
    { n: 'Hammer of Justice', cd: 6, coef: 'p', area: 'row', cc: ['stun', 1, 30] },
    { n: 'Blessed Hammer', w: 1, mod: { stat: 'dmgUp', val: 'p' } } ],
  jaeger: [
    { n: 'Fatal Attraction', cd: 10, coef: 'p', area: 'row', cc: ['stun', 2] },
    { n: 'Game of Chance', cd: 8, coef: 'p', area: 'single', chance: 50, elseHealTarget: 50 },
    { n: 'Rumormonger', cd: 9, vuln: ['p', 3], area: 'single' },
    { n: 'Sound of Silence', w: 1, cd: 12, coef: 'q', area: 'single', cc: ['silence', 5] } ],
  petra: [
    { n: 'Dichotomy', cd: 8, coef: 'p', area: 'single', cc: ['stun', 1.5, 50], atkDown: [20, 2] },
    { n: 'Change of Fate', cd: 6, coef: 'p', area: 'single', rollMul: [0.05, 6] },
    { n: 'Turn Card', cd: 10, heal: { coef: 'p', who: 'lowhp', rollMul: [0.05, 4] } },
    { n: 'Weighted Deck', w: 1, rollBoost: 'p' } ],
  alcar: [
    { n: 'Glorious Mark', cd: 12, inv: 2, team: { dr: 'p', dur: 2 }, ccImmune: 2 },
    { n: 'Boneshatter', cd: 7, coef: 'p', area: 'row', vuln: [20, 2] },
    { n: 'Second Wind', afterSkill: 'Glorious Mark', regen: { coef: 'p', dur: 5 } },
    { n: 'Flagbearer', w: 1, afterSkill: 'Glorious Mark', team: { atk: 'p', dur: 2.5 } } ],
  rosa: [
    { n: 'Battle Focus', cd: 15, cleanse: 1, ccImmune: 5, team: { atk: 'p', dur: 5 } },
    { n: 'Flutterfang', cd: 8, coef: 'p', area: 'row' },
    { n: 'Swoon Chakra', cd: 10, asDownAll: [20, 4] },
    { n: 'Night Reverie', w: 1, afterSkill: 'Battle Focus', self: { atk: 'p', dur: 999 } } ],
  margot: [
    { n: 'Ambush', cd: 10, coef: 'p', area: 'row' },
    { n: 'Parry', mod: { stat: 'dodge', val: 'p' } },
    { n: 'Stiletto', cd: 7, coef: 'p', area: 'single', pick: 'rand', cc: ['immobilize', 1.5] },
    { n: 'Indefensible', w: 1, onBasic: { coef: 45, area: 'single', chance: 40 } } ],
  'long-fei': [
    { n: 'Ambrosia', cd: 12, self: { as: 'p', dur: 4 }, ccImmune: 4 },
    { n: 'Above And Beyond', mod: { stat: 'dr', val: 'p', cond: 'hp<50' } },
    { n: 'Mountain Mover', mod: { stat: 'atk', val: 'p', cond: 'hp<50' } },
    { n: 'Strong Brew', w: 1, lifestealDuring: 'Ambrosia', pct: 15, extendDur: 1.5 } ],
  vivian: [
    { n: 'Gilded Barrage', cd: 10, coef: 'p', area: 'row', pick: 'back', asDown: [50, 2] },
    { n: 'Lucky Strike', cd: 5, coef: 'p', area: 'single', pick: 'rand', doubleChance: 50 },
    { n: 'Priceless Shot', cd: 10, dot: { coef: 'p', every: 1, dur: 3 }, area: 'row' },
    { n: 'Refined Gunplay', w: 1, onCast: { coef: 'p', area: 'single', pick: 'rand' } } ],
  thrud: [
    { n: 'Axe Flurry', cd: 10, coef: 'p', hits: 5, area: 'row', pick: 'rand' },
    { n: 'Brutal Throw', cd: 7, coef: 'p', area: 'row', cc: ['stun', 1.5] },
    { n: 'Feast of the Pack', cd: 14, team: { atk: 'p', dur: 8 } },
    { n: "Berserker's Edge", w: 1, ccOnSkill: { skill: 'Axe Flurry', chance: 35, sec: 1 } } ],
  yang: [
    { n: 'Kin Throw', cd: 10, coef: 'p', hits: 2, area: 'row' },
    { n: 'Combo', onBasic: { coefSelf: 100, chance: 'p', area: 'single' } },
    { n: 'Deadshot', mod: { stat: 'crit', val: 'p' } },
    { n: 'Quick Draw', w: 1, cd: 9, coef: 'p', hits: 5, area: 'single', pick: 'rand' } ],
  triton: [
    { n: 'Tidewill', cd: 10, inv: 2, coef: 'p', area: 'row' },
    { n: 'Regal Wrath', cd: 10, self: { atk: 'p', def: 'q', dur: 4 } },
    { n: 'Striking Hit', onBasic: { coef: 'p', area: 'single', pick: 'rand' } },
    { n: 'Magnetic Reformation', w: 1, mod: { stat: 'dmgUp', val: 'p' } } ],
  sophia: [
    { n: 'Puppet Master', cd: 10, coef: 'p', area: 'row', cc: ['confuse', 1] },
    { n: 'Scalding Mark', cd: 6, coef: 'p', area: 'single', vuln: ['q', 4] },
    { n: 'Scalding Mark - Lash', mod: { stat: 'atk', val: 'p' }, vsMarkedDmg: 'q' },
    { n: 'Eyes of Obedience', w: 1, ccOnBasic: { chance: 'p', kind: 'confuse', sec: 1 } } ],
  ava: [
    { n: 'Color Bomb', cd: 10, dot: { coef: 'p', every: 0.5, dur: 3 }, area: 'row' },
    { n: 'Corruption Bomb', cd: 8, dot: { coef: 'p', every: 0.5, dur: 2 }, area: 'single', vuln: ['q', 2] },
    { n: 'Disguise Pigment', mod: { stat: 'def', val: 'p' } },
    { n: 'Irradiance', w: 1, mod: { stat: 'dmgUp', val: 'p' } } ],
  charles: [
    { n: 'Vengeance', cd: 9, coef: 'p', area: 'row', cc: ['stun', 1], self: { atk: 'q', dur: 2 } },
    { n: 'Parting Gift', onDeath: { coef: 'p', area: 'all' } },
    { n: 'Nimble Soul', incoming: { chance: 'p', dr: 50 } },
    { n: 'Mechanic', w: 1, heal: { pct: 'p', who: 'self' }, cond: 'hp<50', once: 1, onceDef: 'q' } ],
  'wee-and-woo': [
    { n: 'High Ground', cd: 10, coef: 'p', area: 'row' },
    { n: 'Incendiaries', cd: 7, coef: 'p', area: 'row', dot: { coef: 25, every: 0.5, dur: 2 } },
    { n: 'Frontal Support', mod: { stat: 'atk', val: 'p' } },
    { n: 'Zero Sympathy', w: 1, afterSkill: 'High Ground', team: { as: 'p', dur: 5 } } ],
  diego: [
    { n: 'Undefendable', cd: 10, shield: { coef: 'p', dur: 5 } },
    { n: 'Blade Soul', mod: { stat: 'atk', val: 5 }, enemyAtkDown: 5 },
    { n: 'Shadow Flicker', mod: { stat: 'dodge', val: 'p' }, critBonus: 20 },
    { n: 'Doomblade', w: 1, shieldUp: 'p' } ],
  liz: [
    { n: 'Bubbletopia', cd: 10, coef: 'p', area: 'row', cc: ['disable', 1.5] },
    { n: 'Slow Medicine', cd: 8, coef: 'p', area: 'row', asDown: [50, 3] },
    { n: 'Quick Brew', mod: { stat: 'as', val: 'p' } },
    { n: 'Bubble Splash', w: 1, mod: { stat: 'atk', val: 'p' } } ],
  luna: [
    { n: 'Starfall', cd: 10, coef: 'p', area: 'row', cc: ['stun', 1.5] },
    { n: 'Arrow Storm', cd: 6, coef: 'p', area: 'row' },
    { n: 'One Hunt', perKill: { stat: 'atk', val: 'p', max: 15 } },
    { n: "Stars' Glory", w: 1, shield: { pctMax: 'p', dur: 5 }, cd: 12 } ],
};
