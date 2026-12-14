#!/bin/bash
# Rebuild the standalone game from the repository owner's uploaded archive.
set -eu
root=$(pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
unzip -q Isfahan-Project-main.zip -d "$work"
cd "$work/Isfahan-Project-main"
npm ci --ignore-scripts --no-audit --no-fund
sed -i "1594s/load();applyPrefs()/load();S.onboarded=true;applyPrefs()/;1594s/go('home')/go('battle')/;1594s/initAutoUpdate({page:'app'});//" src/app/main.js
sed -i '/^initAutoUpdate(/d' src/features/{chop/game,admin/panel}.js
SITE_URL=https://mrosram.github.io/Jam-Life/cityplay/ npm run build
rm dist/{sw.js,sitemap.xml,robots.txt}
rm -rf "$root/frontend/public/cityplay"
cp -r dist "$root/frontend/public/cityplay"
