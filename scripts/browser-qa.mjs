import c from "@sparticuz/chromium";
import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: await c.executablePath(),
});
try {
  const p = await b.newPage({
    deviceScaleFactor: 0.75,
    serviceWorkers: "block",
  });
  p.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
  const base = process.env.QA_URL || "http://localhost:3100";
  for (const path of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["/"]) {
    await p.goto(base + path, { timeout: 60000 });
    await p.waitForTimeout(900);
    for (const width of [
      1440, 390, 320, 360, 600, 768, 1024, 1280, 1536, 1920,
    ]) {
      await p.setViewportSize({ width, height: 1000 });
      await p.waitForTimeout(150);
      const issues = await p.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...Array.from(document.images)
          .filter((i) => i.complete && !i.naturalWidth)
          .map((i) => i.src),
      ]);
      if (issues[0] > 0 || issues.length > 1) console.log(path, width, issues);
      if ([1440, 390, 768].includes(width))
        await p.screenshot({
          path: `/tmp/${path.replaceAll("/", "_")}${width}.png`,
        });
    }
    console.log(path, await p.title());
  }
} finally {
  await b.close();
}
