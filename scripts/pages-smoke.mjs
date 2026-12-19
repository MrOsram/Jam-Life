#!/usr/bin/env node
/**
 * Headless-Chromium smoke test for the GitHub Pages export (.pages/out).
 *
 * Serves the artifact under its real /Jam-Life/ base path, crawls every
 * prerendered route plus the query-driven pages, exercises a few key
 * interactions (navigation, search, add-to-cart) and fails on JavaScript
 * errors or any 404 that belongs to the artifact itself. 404s of /api/*
 * are EXPECTED — the static demo has no backend and every page must
 * degrade gracefully instead.
 *
 * Prereq:  python3 scripts/pages-build.py && npm run build --prefix .pages
 * Run:     LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/pages-smoke.mjs
 *          (LD_LIBRARY_PATH only needed where the bundled Chromium lacks
 *           system NSS libs; extract @sparticuz/chromium's al2023.tar.br
 *           once if ldd reports missing libraries.)
 */
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, normalize, extname } from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import { chromium as pw } from "playwright";

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)));
const OUT = join(ROOT, ".pages", "out");
const PORT = Number(process.env.SMOKE_PORT || 8901);

if (!existsSync(join(OUT, "index.html"))) {
  console.error("missing .pages/out — run: python3 scripts/pages-build.py && npm run build --prefix .pages");
  process.exit(2);
}

// Serve OUT at /Jam-Life exactly like GitHub Pages does.
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webp": "image/webp", ".png": "image/png",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/Jam-Life") path = "/Jam-Life/";
  if (!path.startsWith("/Jam-Life/")) { res.writeHead(404).end("outside base path"); return; }
  let rel = normalize(path.slice("/Jam-Life/".length));
  if (rel.startsWith("..")) { res.writeHead(403).end(); return; }
  let file = join(OUT, rel);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file) && existsSync(file + ".html")) file += ".html";
  if (!existsSync(file)) { res.writeHead(404, { "content-type": "text/plain" }).end("not found"); return; }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(PORT, "0.0.0.0", r));
const BASE = `http://127.0.0.1:${PORT}/Jam-Life`;

const exe = await chromium.executablePath();
const browser = await pw.launch({ executablePath: exe, args: chromium.args, headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });

const problems = [];
const visited = new Set();
const API_404 = /\/api\//; // graceful degradation, not an artifact defect.

async function visit(path) {
  // GitHub Pages serves every route as a directory index: canonicalize to
  // trailing slash (matters for relative asset resolution inside iframes).
  path = path.replace(/^(\/[^?#]*[^/?#])$/, "$1/");
  const url = BASE + path;
  if (visited.has(url)) return;
  visited.add(url);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
  page.on("console", (m) => {
    const t = m.text();
    // Resource 404s are reported by the response listener with their URL;
    // the console copy carries none and is dominated by expected /api/ noise.
    if (m.type() === "error" && t.includes("Failed to load resource") && t.includes("404")) return;
    // GitHub Pages does not proxy OpenStreetMap tiles, and the restricted
    // smoke sandbox can close that third-party connection. The Leaflet layer
    // remains interactive; ignore only this route's generic tile-load message,
    // while keeping all application exceptions and artifact-owned failures.
    if (
      m.type() === "error" &&
      path.split("?")[0].replace(/\/$/, "") === "/map" &&
      t.startsWith("Failed to load resource: net::ERR_CONNECTION_CLOSED")
    ) return;
    if (m.type() === "error") errs.push("console: " + t.slice(0, 200));
  });
  page.on("response", (r) => {
    // Only artifact-owned failures count: /Jam-Life/* that is not a backend
    // probe. /api/* 404s are the documented graceful degradation.
    if (r.status() >= 400 && r.url().includes("/Jam-Life") && !API_404.test(r.url())) {
      errs.push(r.status() + " " + r.url().replace(BASE, ""));
    }
  });
  try {
    const resp = await page.goto(url, { waitUntil: "networkidle", timeout: 25000 });
    if (!resp || resp.status() >= 400) errs.push("HTTP " + (resp && resp.status()));
    const text = (await page.innerText("body")).replace(/\s+/g, " ").trim();
    // The /play landing page is an iframe game shell: its text is the chrome
    // around the frame, so a short body is expected there.
    const bare = path.split("?")[0].replace(/\/$/, "");
    if (text.length < 40 && bare !== "/play") errs.push("empty body (" + text.length + ")");
    if (errs.length) problems.push({ path, errs: errs.slice(0, 4) });
    const links = await page.$$eval("a[href]", (as) =>
      as.map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("/Jam-Life")),
    );
    for (const h of links) {
      const p = h.replace("/Jam-Life", "").split("#")[0].split("?")[0];
      if (p && !visited.has(BASE + p) && visited.size < 140) queue.push(p);
    }
    console.log((problems.some((x) => x.path === path) ? "FAIL " : "ok   ") + path);
  } catch (e) {
    problems.push({ path, errs: [String(e).slice(0, 200)] });
    console.log("ERR  " + path);
  } finally {
    await page.close();
  }
}

async function interact(name, fn) {
  try { await fn(); console.log("ok   [interaction] " + name); }
  catch (e) { problems.push({ path: "[interaction] " + name, errs: [String(e).slice(0, 240)] }); console.log("FAIL [interaction] " + name); }
}

// Seed: static routes from disk + query pages the crawler cannot discover.
const queue = [];
for (const file of await import("node:fs").then((fs) =>
  (function walk(dir, acc = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p, acc);
      else if (e.name === "index.html") acc.push(p);
    }
    return acc;
  })(OUT, []),
)) {
  const route = file.slice(OUT.length).replace(/\/index\.html$/, "") || "/";
  if (route !== "/404" && route !== "/_not-found") queue.push(route);
}
queue.unshift("/store/?id=s3", "/m/?id=nakhl", "/menu/?id=s3", "/visit/?id=s3",
  "/order/?id=demo-1", "/board/?id=xyz", "/search/?q=pizza");

while (queue.length) await visit(queue.shift());

await interact("home → store link", async () => {
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('a[href*="/store/?id="]').first().click();
  await page.waitForURL(/\/Jam-Life\/store\/\?id=/, { timeout: 10000 });
  await page.close();
});
await interact("search typing", async () => {
  const page = await ctx.newPage();
  await page.goto(BASE + "/search/", { waitUntil: "networkidle" });
  await page.locator("input[type=search], input[type=text]").first().fill("پیتزا");
  await page.waitForTimeout(700);
  const n = await page.locator("a[href*='/store/?id='], a[href*='/m/?id=']").count();
  if (n < 1) throw new Error("no results after query");
  await page.close();
});
await interact("menu add-to-cart", async () => {
  const page = await ctx.newPage();
  await page.goto(BASE + "/m/?id=s3", { waitUntil: "networkidle" });
  await page.locator('button[aria-label*="افزودن"]').first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
  const text = await page.innerText("body");
  if (!/سبد خرید|مشاهده سبد/.test(text)) throw new Error("cart feedback missing");
  await page.close();
});

console.log(`\nsmoke: ${visited.size} pages, ${problems.length} problems`);
for (const p of problems) console.log(" - " + p.path + " :: " + p.errs.join(" | "));
await browser.close();
server.close();
process.exit(problems.length ? 1 : 0);
