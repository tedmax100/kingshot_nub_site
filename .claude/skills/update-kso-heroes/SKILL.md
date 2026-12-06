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
4. To push the data into the pages, run `bash scripts/update_heroes.sh --pages` (or `node scripts/build_hero_tables.mjs`). It rewrites ONLY the block between `<!-- AUTO:hero-traits:start -->` and `<!-- AUTO:hero-traits:end -->` in `index.html` and `en.html` (skill-trait table + auto section for Gen 10+ heroes; Gen 8 and Gen 9 are hand-written). Never hand-edit inside that block.
5. New heroes' expedition/widget skills show English on the zh page until translated: add zh templates (with `%{n1}`/`%{n2}` placeholders) to `data/skill_desc_zh.json`, keyed by English skill name.
6. New Mythic heroes need an entry in `data/hero_traits_curated.json` (`[skill, zh, en]` per column) or they are missing from the trait table; read their skill text and fill it in.
7. The hand-written tables/prose above the block (tiers, notes, base stats) are NOT auto-updated. After a refresh, check them against the new data: base stats (`conquest.attack/defense/health`), skill names/values, and absolute claims such as 'highest', 'only', 'immune'.

## Outputs (data/)
- `kso_heroes_merged.json` — full data; `kso_hero_mechanics.json` / `kso_hero_editorial.json` — split halves
- `kso_rating_roles.json` — the 7 rating keys
- `kso_skill_tags.json` — derived traits: aoe, frontal, targets_backline, prioritizes_heroes, stun_cc, once_per_battle, hp_conditional, proc_chance, timing (tick_interval_s, durations_s)
- `hero_traits_curated.json` — hand-checked per-hero trait text (zh+en) used by the page generator
- `skill_notes_external.json` — hand-verified overrides + sources; `history/` — dated snapshots

## Caveats
- robots.txt allows generic crawlers but sets `ai-train=no`: use for personal reference only, never for AI training; keep the 1s delay.
- No public cooldown data exists; `cooldown_s` stays null unless measured in-game.
- Tags are regex-derived from English text; treat as a first pass.
- If the scraper throws on `indexOf` / `match` of null, the site changed its bundle layout: inspect `/assets/useHeroes-*.js` and fix the markers in `scripts/scrape_kso_heroes.mjs` (`const T=`, `}],Q=[`, `const e=`, `];export{`).

- Data quirk: an expedition effect's `targets` tag can disagree with the description (e.g. Ava's Light and Cold is tagged `cavalry` but is squad-wide in-game, confirmed by the user). Trust the description text, and when the two conflict, ask the user to check in-game.

- `data/gen9_preview_heroes.json` is hand-transcribed PREVIEW data (kingshotguide.com, unverified) and is NOT refreshed by the kso scrape. When Kingshot Optimizer adds Gen 9, compare it against that file, correct the Gen 9 section and the file, then delete the preview flag.
