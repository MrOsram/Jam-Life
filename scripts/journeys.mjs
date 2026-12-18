import c from "@sparticuz/chromium";
import { chromium } from "playwright";
import assert from "node:assert/strict";
// Local demo only: creates a trial board. Never run against hosted stores.
const base = "http://localhost:3000";
const browser = await chromium.launch({
  args: ["--no-sandbox"],
  executablePath: await c.executablePath(),
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.goto(base);
  await p.waitForTimeout(700);
  await p.locator(".city-shops button").first().click();
  await p.locator(".city-shops button[aria-pressed=true]").first().waitFor();
  const input = p.locator("#city-query");
  await input.fill("پیتزا");
  await p.locator("#city-hits a").first().waitFor();
  await input.press("ArrowDown");
  await input.press("Enter");
  await p.waitForURL("**/store/**");
  console.log("Favorite and keyboard search passed");
  await p.locator(".ms-item-ctl button:enabled").first().click();
  await p.locator(".city-bag b").waitFor();
  await p.locator(".city-bag").click();
  await p.waitForURL("**/cart");
  await p.reload();
  await p.locator('a[href="/checkout"]').first().click();
  await p.waitForURL("**/checkout");
  console.log("Add product, cart reload and checkout navigation passed");
  await p.goto(base + "/compare?q=شیر");
  await p.locator(".price-summary").waitFor();
  await p.locator(".opinions summary").first().click();
  await p
    .getByText(/هنوز نظری|نظرات عمومی/)
    .first()
    .waitFor();
  await p.getByLabel("حداکثر قیمت").fill("۱");
  await p.getByText("حذف محدودیت‌ها").click();
  await p.locator(".price-summary").waitFor();
  console.log("Price and review checks passed");
  await p.goto(base + "/studio");
  await p.locator(".editor:not([inert])").waitFor();
  await p.getByPlaceholder("مثلاً کافه نخل").fill("آزمون جم");
  await p
    .locator("textarea")
    .fill("لاته ۹۵ هزار تومان - با شیر تازه\nکیک شکلاتی ۱۲۰۰۰۰");
  await p.getByText("افزودن به منو", { exact: true }).click();
  await p.locator(".dish").nth(1).waitFor();
  await p.reload();
  await p.locator(".dish").nth(1).waitFor();
  await p.locator(".publish").click();
  await p.locator("#menu-qr").waitFor();
  const url = await p.getByText("منوی منتشرشده").getAttribute("href");
  await p.goto(url);
  await p.getByText("آزمون جم").waitFor();
  assert.equal(await p.locator(".dish img").count(), 2);
  console.log("Draft, publication, QR and public board passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
