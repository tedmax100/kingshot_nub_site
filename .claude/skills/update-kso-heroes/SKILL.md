---
name: update-kso-heroes
description: Refresh Kingshot hero data (ratings, skills, AoE/backline traits) from kingshotoptimizer.com and report what changed. Use when the user asks to update/sync hero data, check for new heroes or tier changes, or re-scrape kingshotoptimizer.
---

# Update Kingshot hero data

Data lives inside kingshotoptimizer.com's JS chunks (no API). Chunk hashes change on each deploy, so the scraper rediscovers them from `/heroes/browse/`.

## Steps
1. Run `bash scripts/update_heroes.sh` from the repo root (needs node; makes 4 requests, 1s apart).
2. Read the "Changes since last run" section and report: new heroes, rating changes, skill changes, text changes.
3. If a new hero appears, check `data/kso_skill_tags.json` for it and, if its skill text implies back-row / heroes-first targeting that the regex missed, add an entry to `data/skill_notes_external.json` -> `overrides` (key `<hero_id>:<Skill Name>`), then rerun `node scripts/tag_skills.mjs`.
4. If the user wants site pages updated (`en.html` etc.), do that as a separate, explicit step.

## Outputs (data/)
- `kso_heroes_merged.json` — full data; `kso_hero_mechanics.json` / `kso_hero_editorial.json` — split halves
- `kso_rating_roles.json` — the 7 rating keys
- `kso_skill_tags.json` — derived traits: aoe, frontal, targets_backline, prioritizes_heroes, stun_cc, once_per_battle, hp_conditional, proc_chance, timing (tick_interval_s, durations_s)
- `skill_notes_external.json` — hand-verified overrides + sources; `history/` — dated snapshots

## Caveats
- robots.txt allows generic crawlers but sets `ai-train=no`: use for personal reference only, never for AI training; keep the 1s delay.
- No public cooldown data exists; `cooldown_s` stays null unless measured in-game.
- Tags are regex-derived from English text; treat as a first pass.
- If the scraper throws on `indexOf` / `match` of null, the site changed its bundle layout: inspect `/assets/useHeroes-*.js` and fix the markers in `scripts/scrape_kso_heroes.mjs` (`const T=`, `}],Q=[`, `const e=`, `];export{`).
