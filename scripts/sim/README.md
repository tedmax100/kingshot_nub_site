# Hero scoring simulators (experimental)

`node scripts/sim/run_all.mjs` -> `data/sim_scores.json`. Skill model: `skill_model.mjs` (hand-encoded from skill text).

## Expedition — `score_expedition.mjs`  (usable)
Analytic expected-multiplier model: same-kind buffs add, different kinds multiply; proc/periodic uptime; troop-mix coverage;
stat term from `expedition_stats`. Roles: bear_lead, bear_joiner, pvp_rally_lead, pvp_garrison_lead, pvp_joiner.
Validation (Spearman vs the site's editorial ratings, 37 heroes): bear_lead 0.83, bear_joiner 0.94, pvp_rally_lead 0.81,
pvp_garrison_lead 0.79, pvp_joiner 0.55. Assumptions: `CFG` (troop mixes, S0=800, uptime rules).

## Conquest/Arena — `conquest_sim.mjs`, `score_conquest.mjs`  (NOT validated; do not publish rankings)
5v5 Monte-Carlo with cooldowns/CC/AoE/targeting. The game publishes NO cooldowns, damage formula, attack speed or escort rules,
so these are guesses (`CFG`, `cd` fields). `calibrate.mjs` sweeps them: ranking is moderately stable across parameters
(rho 0.75-0.9) but correlates ~0 (-0.2..0.2) with the site's arena rating in every configuration. Treat it as a toy for
"what would X do under these assumptions", not as a rating. To improve it we need in-game measurements
(skill cooldowns, damage formula, escort handling).

## Lineup scoring — `scoreTrio(heroes, role)` in `score_expedition.mjs`
Scores a whole 3-hero march (one Infantry + one Cavalry + one Archer; skills of all three combined: same kind adds, different kinds multiply).
Use only for LARGE gaps. Check against the community-tested picks on the page: the model prefers Zoe over Alcar as Bear infantry,
while community testing says Alcar is better, so differences under ~10% are within model error. Gen 8 picks on the page were only changed where the gap was large AND the site's own outlook agreed (Luna > Yang). NOTE: an earlier version claimed Diego > Long Fei for Bear using the wrong baseline - the F2P Bear infantry is Zoe, and the model rates Zoe above Diego (9.25 vs 8.04 with Yang + Ava).

## Model fixes (2026-12-06)
- `lethality_down` (Charles' Intimidation) was not counted at all, and `enemy_lethality_down` (Marlin, Jaeger) was wrongly counted as an
  OFFENSE bonus. Both are defensive only now. Effect: Charles' garrison score 2.20 -> 2.57. Correlations vs the site are unchanged or better.
- `on_attack` skills are assumed always active, except Terror-conditional ones.
- `data/gen9_preview_heroes.json` holds Gen 9 PREVIEW data transcribed from kingshotguide.com (unverified, not part of the kso scrape).
