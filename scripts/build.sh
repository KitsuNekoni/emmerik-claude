#!/usr/bin/env bash
# Rebuilds everything the skill ships with, from src/:
# header images, the bundled converter, the empty Word template and the claude.ai zip.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
skill=plugins/emmerik/skills/word-document

npm ci --no-audit --no-fund
node src/render-assets.mjs
npx esbuild src/md2docx.mjs --bundle --platform=node --format=esm --target=node18 \
    --legal-comments=eof --log-level=warning \
    --banner:js="// Built from src/ by scripts/build.sh; do not edit. Includes docx (MIT) and marked (MIT)." \
    --outfile="$skill/scripts/md2docx.mjs"
node src/build-template.mjs
node src/zip-skill.mjs
