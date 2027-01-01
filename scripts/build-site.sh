#!/usr/bin/env bash
set -euo pipefail

destination="${1:-_site}"
build_id="${ORBIT_BUILD_ID:-}"

if [[ ! "$build_id" =~ ^[0-9a-f]{40}$ ]]; then
  echo "ORBIT_BUILD_ID must be a 40-character lowercase commit SHA" >&2
  exit 1
fi

rm -rf "$destination"
mkdir -p "$destination"
cp index.html styles.css manifest.webmanifest sw.js .nojekyll "$destination/"
cp -R src "$destination/"
cp -R icons "$destination/"
sed -i "s/__ORBIT_BUILD_ID__/$build_id/g" "$destination/sw.js"

test -s "$destination/index.html"
test -s "$destination/styles.css"
test -s "$destination/manifest.webmanifest"
test -s "$destination/sw.js"
test -s "$destination/src/onboarding.js"
test -s "$destination/src/app.js"
test -s "$destination/src/platform/browser/service-worker.mjs"
test -s "$destination/src/features/age/ui.mjs"
test -s "$destination/src/features/currency/ui.mjs"
test -s "$destination/src/features/datetime/ui.mjs"
test -s "$destination/src/features/trade/ui.mjs"
test -s "$destination/src/features/weight/ui.mjs"
test -s "$destination/src/features/history/ui.mjs"
test -s "$destination/src/features/calendar/ui.mjs"
test -s "$destination/src/core/local-date.mjs"
test -s "$destination/src/core/format.mjs"
test -s "$destination/src/core/storage.mjs"
test -s "$destination/src/i18n/catalog.mjs"
test -f "$destination/.nojekyll"
test -d "$destination/icons"
grep -Fq "$build_id" "$destination/sw.js"
if grep -Fq "__ORBIT_BUILD_ID__" "$destination/sw.js"; then
  echo "Unstamped service-worker build placeholder remains" >&2
  exit 1
fi

for excluded in README.md SECURITY.md capacitor.config.ts package.json docs tests tools previews; do
  if [[ -e "$destination/$excluded" ]]; then
    echo "Development-only path unexpectedly staged: $excluded" >&2
    exit 1
  fi
done

echo "Prepared Pages site at $destination for commit $build_id"
