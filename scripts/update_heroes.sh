#!/usr/bin/env bash
# One-shot refresh of Kingshot Optimizer hero data. Run from repo root: bash scripts/update_heroes.sh
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/history
OLD=""
if [ -f data/kso_heroes_merged.json ]; then
  OLD="data/history/kso_heroes_merged.$(date +%Y%m%d-%H%M%S).json"
  cp data/kso_heroes_merged.json "$OLD"
fi
node scripts/scrape_kso_heroes.mjs
node scripts/tag_skills.mjs
echo; echo "=== Changes since last run ==="
if [ -n "$OLD" ]; then node scripts/diff_heroes.mjs "$OLD" data/kso_heroes_merged.json; else echo "(first run)"; fi
