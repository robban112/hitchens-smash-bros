import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 620 },
  });
  page.on("pageerror", console.error);
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#start:enabled", { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/menu.png" });
  await page.click("#tank");
  await page.click("#start");
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(650);
  await page.keyboard.up("KeyD");
  await page.keyboard.down("KeyJ");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/game.png" });
  await page.keyboard.up("KeyJ");
  await page.keyboard.press("Escape");
  await page.click("#resume", { timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.click("#back");
  assert(await page.isVisible("#menu"));
} finally {
  await browser.close();
}
