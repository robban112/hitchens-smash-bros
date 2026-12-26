import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const big of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1056, height: 594 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.argv[2] || "http://127.0.0.1:5182/");
    await page.waitForSelector("#start:enabled");
    await page.selectOption("#mode", { index: 4 });
    await page.click(big ? "#tank" : "#rogue");
    await page.click("#start");
    await page.evaluate(() => {
      let time = performance.now();
      window.requestAnimationFrame = (cb) => {
        window.frame = cb;
        return 1;
      };
      window.advance = (n) => {
        while (n--) window.frame((time += 1000 / 60));
      };
    });
    await page.waitForFunction(() => !!window.frame, null, { polling: 40 });
    const advance = (n) => page.evaluate((n) => window.advance(n), n);
    await advance(5);
    const durations = big ? [20, 22, 37] : [14, 15, 16, 30];
    let offset = 0;
    for (let i = 0; i < durations.length; i++) {
      await page.keyboard.press("KeyJ");
      const target = (big ? [8, 9, 12] : [4, 5, 6, 9])[i];
      await advance(target + offset);
      await page.screenshot({
        path: "test-results/" + (big ? "axe" : "dagger") + i + ".png",
      });
      await advance(durations[i] - target - 3);
      offset = 3;
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
