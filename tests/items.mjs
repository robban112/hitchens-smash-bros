import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  await page.goto(process.argv[2] || "http://127.0.0.1:5183/");
  await page.click("#help", { timeout: 6000 });
  await page.click("#guide");
  const imgs = await page
    .locator("#items canvas")
    .evaluateAll((cs) => cs.map((c) => c.toDataURL()));
  assert.equal(new Set(imgs).size, 10);
  await page
    .locator("dialog[open]")
    .screenshot({ path: "test-results/items.png" });
  await page.click("#guide");
  await page.keyboard.press("Escape");
  await page.selectOption("#mode", { index: 4 });
  await page.click("#start");
  await page.evaluate(() => {
    const ctx = document.querySelector("#effects").getContext("2d");
    const draw = ctx.drawImage.bind(ctx);
    ctx.drawImage = (img, ...args) => {
      if (img.closest?.("#items")) document.body.dataset.drop = "yes";
      draw(img, ...args);
    };
  });
  await page.waitForSelector("body[data-drop=yes]", { timeout: 25000 });
  await page.screenshot({ path: "test-results/pickup.png" });
} finally {
  await browser.close();
}
