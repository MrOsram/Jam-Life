#!/usr/bin/env python3
"""Stage the root Jam Life app (src/) as a static GitHub Pages export.

GitHub Pages can only serve static files, so the staged copy under ``.pages/``
(gitignored) differs from the real app in ``src/`` in five deliberate ways:

1. ``output: "export"`` with ``basePath: "/Jam-Life"`` and ``trailingSlash``.
2. API route handlers (``src/app/api/**``, ``src/app/health``) are removed —
   they require the PostgreSQL/Django backend Pages cannot run.
3. The six dynamic segment routes become query-driven static pages
   (``/store/[id]`` -> ``/store/?id=...``) because a static export can only
   ship one HTML file per route.
4. ``export const dynamic = "force-dynamic"`` segments are stripped and a
   layout-level Suspense boundary is added so ``useSearchParams`` pages can
   prerender; the service worker registration is dropped (its absolute
   ``/sw.js`` path would escape the ``/Jam-Life/`` base path).
5. In-code references to routes and to public assets are rewritten for the
   ``/Jam-Life/`` base path (``<Link href>`` needs no prefix — Next applies
   basePath itself; raw ``<a href>`` and asset URLs do).

Run from the repository root:  python3 scripts/pages-build.py
"""

from __future__ import annotations

import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".pages"

# ---------------------------------------------------------------- stage
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

for name in ("src", "public"):
    shutil.copytree(ROOT / name, OUT / name)
for name in ("package.json", "tsconfig.json", "postcss.config.mjs"):
    shutil.copy2(ROOT / name, OUT / name)
os.symlink(ROOT / "node_modules", OUT / "node_modules")

# Static export config (replaces the server-oriented next.config.mjs).
(OUT / "next.config.mjs").write_text(
    "export default {\n"
    '  output: "export",\n'
    '  basePath: "/Jam-Life",\n'
    "  trailingSlash: true,\n"
    "  images: { unoptimized: true },\n"
    "};\n",
    encoding="utf-8",
)

# ------------------------------------------------- server-only routes
shutil.rmtree(OUT / "src/app/api")
shutil.rmtree(OUT / "src/app/health")

# ------------------------------------- dynamic segments -> query pages
WRAPPERS: dict[str, str] = {
    "store": '''"use client";
import { useSearchParams } from "next/navigation";
import { MarketplaceStorePage } from "@/components/marketplace/store-page";
import { store } from "@/lib/data";

export default function Page() {
  const id = useSearchParams().get("id") || "";
  const s = store(id);
  if (!s) return <p className="compare city-width">فروشگاه پیدا نشد.</p>;
  return <MarketplaceStorePage storeId={s.id} />;
}
''',
    "m": '''"use client";
import { useSearchParams } from "next/navigation";
import { DigitalMenuPage } from "@/components/features/digital-menu-page";
import { store } from "@/lib/data";

export default function Page() {
  const key = useSearchParams().get("id") || "";
  const s = store(key);
  if (!s) return <p className="compare city-width">منوی این فروشگاه پیدا نشد.</p>;
  return <DigitalMenuPage storeId={s.id} initialStore={s} />;
}
''',
    "order": '''"use client";
import { useSearchParams } from "next/navigation";
import { OrderTrackingPage } from "@/components/features/order-tracking-page";

export default function Page() {
  const id = useSearchParams().get("id") || "";
  return <OrderTrackingPage orderId={id} />;
}
''',
    "visit": '''"use client";
import { useSearchParams } from "next/navigation";
import VisitClient from "@/components/features/visit-page";

export default function Page() {
  const storeId = useSearchParams().get("id") || "";
  return <VisitClient storeId={storeId} />;
}
''',
    "menu": '''"use client";
import { useSearchParams } from "next/navigation";
import { DigitalMenuPage } from "@/components/features/digital-menu-page";
import { store } from "@/lib/data";

/* QR alias: historically /menu/[slug] redirected to /m/?id=slug&table=N. */
export default function Page() {
  const key = useSearchParams().get("id") || "";
  const s = key ? store(key) : undefined;
  if (!s) return <p className="compare city-width">منو پیدا نشد؛ کد QR را دوباره اسکن کنید.</p>;
  return <DigitalMenuPage storeId={s.id} initialStore={s} />;
}
''',
    "board": '''"use client";
import { useSearchParams } from "next/navigation";

/* Studio boards are stored in PostgreSQL; the static demo cannot read them. */
export default function Page() {
  useSearchParams();
  return (
    <p className="compare city-width">
      این منو در استودیو ساخته شده و روی نسخهٔ استاتیک سایت در دسترس نیست؛ با اجرای محلی یا نسخهٔ کامل باز کنید.
    </p>
  );
}
''',
}

for route, code in WRAPPERS.items():
    folder = OUT / "src/app" / route
    if not folder.is_dir():
        raise SystemExit(f"expected dynamic route folder missing: {route}")
    for child in list(folder.iterdir()):
        if child.is_dir():
            shutil.rmtree(child)
        else:
            child.unlink()
    (folder / "page.tsx").write_text(code, encoding="utf-8")

# ------------------------------------------------------------ rewrites
ROUTE_RE = r"(store|m|visit|order|board)"

PASSES: list[tuple[str, re.Pattern[str], str]] = [
    # force-dynamic segments cannot exist in a static export.
    ("strip-dynamic", re.compile(r'^export const dynamic = ["\']force-dynamic["\'];\s*\n', re.M), ""),
    # `/store/${x}` -> `/store/?id=${x}` (inside <Link> — Next adds basePath).
    (
        "template-routes",
        re.compile(rf"([\"'`(])/{ROUTE_RE}/" + r"\$\{([^}]+)\}"),
        r"\1/\2/?id=${\3}",
    ),
    # href="/store/s3" -> href="/store/?id=s3" (literal route links).
    (
        "literal-routes",
        re.compile(rf'href="/{ROUTE_RE}/([\w-]+)"'),
        r'href="/\1/?id=\2"',
    ),
    # Raw <a> tags are not basePath-aware: prefix them (Link is, so skip it).
    (
        "raw-a-double",
        re.compile(r'(<a\b[^>]*?href=")(?!Jam-Life/)(/[^"]*)"'),
        r'\1/Jam-Life\2"',
    ),
    (
        "raw-a-braced",
        re.compile(r"(<a\b[^>]*?href=\{['\"])(?!Jam-Life/)(/[^'\"]*)"),
        r"\1/Jam-Life\2",
    ),
    # Public asset URLs (fonts, css images, root webp, favicon, sw.js…) need
    # the base path in code Next does not rewrite (JSX attrs, CSS url(), data).
    # `games/` is deliberately absent: its paths are apiFetch() backend calls.
    (
        "assets",
        re.compile(
            r"([\"'`(])/(?!Jam-Life/)"
            r"((?:[A-Za-z0-9_.-]+/)*[A-Za-z0-9_.$${}-]+\."
            r"(?:webp|png|svg|ico|jpg|jpeg|avif|woff2|ttf|js|html|json|css))"
        ),
        r"\1/Jam-Life/\2",
    ),
    # Asset directories whose URLs may carry query strings or template
    # expressions the extension pass cannot see (`/jamplay/unit-${x}.webp`).
    (
        "asset-dirs",
        re.compile(r"([\"'`(])/(?!Jam-Life/)(jamplay/|cityplay/|fonts/|media/)"),
        r"\1/Jam-Life/\2",
    ),
]

changed: dict[str, int] = {}


def apply_passes(path: Path) -> None:
    text = original = path.read_text(encoding="utf-8")
    for name, pattern, repl in PASSES:
        text, n = pattern.subn(repl, text)
        if n:
            changed[name] = changed.get(name, 0) + n
    if text != original:
        path.write_text(text, encoding="utf-8")


for path in sorted((OUT / "src").rglob("*")):
    if path.suffix in {".ts", ".tsx", ".css"}:
        apply_passes(path)

# Static game pages under public/ carry their own absolute asset links
# (`src="/games/chub-shekan-man.png"` inside the iframe documents).
for path in sorted((OUT / "public").rglob("*.html")):
    apply_passes(path)

# PWA manifest scope/start_url live under the base path.
manifest_path = OUT / "public/manifest.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
manifest["start_url"] = "/Jam-Life/"
manifest["scope"] = "/Jam-Life/"
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# ------------------------------------------------------- layout surgery
layout_path = OUT / "src/app/layout.tsx"
layout = layout_path.read_text(encoding="utf-8")
# Drop the service worker (absolute /sw.js would escape the base path).
layout = re.sub(r'^import ServiceWorkerRegistration from "\./service-worker-registration";\n', "", layout, flags=re.M)
layout = re.sub(r"^[ \t]*<ServiceWorkerRegistration />\n", "", layout, flags=re.M)
# Suspense boundary so useSearchParams pages prerender (CSR bailout rule).
if "Suspense" not in layout:
    layout = layout.replace(
        'import { AuthProvider } from "@/lib/auth";',
        'import { Suspense } from "react";\nimport { AuthProvider } from "@/lib/auth";',
        1,
    )
    layout, n = re.subn(
        r'(<main id="app" tabIndex=\{-1\}>\s*)\{children\}(\s*</main>)',
        r"\1<Suspense fallback={null}>{children}</Suspense>\2",
        layout,
        count=1,
    )
    if n != 1:
        raise SystemExit("could not wrap {children} in Suspense")
layout_path.write_text(layout, encoding="utf-8")

print("staged ->", OUT)
for name, count in changed.items():
    print(f"  {name}: {count}")
