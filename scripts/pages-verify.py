#!/usr/bin/env python3
"""Check the staged static artifact against source, before publishing Pages.

Mirrors the static guarantees the legacy pipeline enforced (every public asset
shipped, every route has an HTML file, every literal link resolves), adapted
for the root app staged by scripts/pages-build.py:

* routes come from ``src/app/**/page.tsx`` — dynamic ``[param]`` folders are
  exported as query pages on their parent route;
* links are read from the *staged* sources, where basePath rewrites already
  happened, and are checked both plain (``<Link>`` — Next adds basePath) and
  ``/Jam-Life/``-prefixed (raw ``<a>`` and assets).

Chromium end-to-end verification of the same artifact is a local/pre-merge
step; this script is the fast deterministic gate inside CI.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/app"
STAGE = ROOT / ".pages"
OUT = STAGE / "out"

if not OUT.is_dir():
    sys.exit("missing .pages/out — run: python3 scripts/pages-build.py && npm run build --prefix .pages")

errors: list[str] = []

# 1. Every public asset is present in the artifact.
assets = {
    p.relative_to(ROOT / "public") for p in (ROOT / "public").rglob("*") if p.is_file()
}
for asset in sorted(assets):
    if not (OUT / asset).is_file():
        errors.append(f"missing asset: {asset}")

# 2. Every route has a prerendered index.html (dynamic segments → parent).
routes: set[Path] = set()
for page in SOURCE.rglob("page.tsx"):
    route = page.parent.relative_to(SOURCE)
    if route.name.startswith("["):  # Pages hosts dynamic details as a query.
        route = route.parent
    routes.add(route)
    if not (OUT / route / "index.html").is_file():
        errors.append(f"missing route: /{route}")

# 3. Every literal href/src in the staged sources resolves to a route or asset.
link_re = re.compile(r'\b(?:href|src)="(/[^"]*)"')
checked = 0
for path in sorted((STAGE / "src").rglob("*")):
    if path.suffix not in {".ts", ".tsx"} or not path.is_file():
        continue
    for raw in link_re.findall(path.read_text(encoding="utf-8")):
        if raw.startswith(("http://", "https://", "data:", "//", "mailto:", "tel:")):
            continue
        target = raw.split("?", 1)[0].split("#", 1)[0].removeprefix("/Jam-Life/").strip("/")
        checked += 1
        if not target:
            if not (OUT / "index.html").is_file():
                errors.append(f"{path}: home link but out/index.html missing")
            continue
        rel = Path(target)
        if rel in routes:
            continue
        if rel in assets or (OUT / rel).is_file():
            continue
        errors.append(f"{path}: no static destination for {raw}")

if errors:
    raise SystemExit("\n".join(errors))
print(f"Checked {len(routes)} routes, {len(assets)} public assets and {checked} literal links.")
