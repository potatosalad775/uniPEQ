#!/usr/bin/env bash
# Everything a change has to pass, in one command: CI's web job and the cloud session's Stop hook
# both run this file, so the two can't disagree about what passing means.
#
#   bash scripts/check.sh
#
# Works from a fresh clone: it installs what's missing. It starts no services, since the component
# specs launch their own headless Chromium. The debug APK is not built here (Gradle takes minutes);
# CI's android job does that.

set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n▶ %s\n' "$*"; }

# Only a tree with no install at all gets one. `npm ci` deletes node_modules first, so guessing
# that an existing install is stale (file times change on every checkout) would wipe a working
# tree, and on Windows fail halfway on a file the dev server holds open.
if [ ! -d node_modules ]; then
	step "npm ci"
	npm ci
fi

# A no-op when this Playwright version's Chromium is already there. Chromium's system libraries
# need root (`npx playwright install-deps chromium`), so CI and the cloud setup script add those.
step "Chromium for the component specs"
npx playwright install chromium

step "npm run check"
npm run check

step "npm run lint"
npm run lint

step "npm test"
npm test

step "npm run build"
npm run build

printf '\n✔ All checks passed\n'
