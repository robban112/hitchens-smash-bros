import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://127.0.0.1:5183/");
  await p.waitForSelector("#start:enabled");
  await p.selectOption("#mode", { index: 4 });
  await p.selectOption("#stocks", "1");
  await p.click("#start");
  await p.waitForSelector("#countdown.go");
  await p.keyboard.press("k", { delay: 95 });
  await p.waitForTimeout(1000);
  async function lose() {
    await p.keyboard.down("a");
    await p.waitForSelector("#overlay.results:not([hidden])");
    await p.keyboard.up("a");
    await p.waitForTimeout(600);
  }
  await lose();
  await p.screenshot({ path: "test-results/results.png" });
  assert.equal(await p.locator("#overlay button:visible").count(), 2);
  assert.notEqual(
    await p.locator(".damageTotal strong").first().innerText(),
    "0 %",
  );
  await p.click("#again");
  await p.waitForSelector("#countdown.go");
  await lose();
  assert.deepEqual(await p.locator(".damageTotal strong").allTextContents(), [
    "0 %",
    "0 %",
  ]);
  if (!process.argv[2]) {
    await p.evaluate(async () => {
      const { showResults } = await import("/src/results.ts");
      const { Game } = await import("/src/game.ts");
      const g = new Game();
      g.setup([3, 5, 4, 0, 1, 7].map((hero, i) => ({ hero, cpu: i > 1 })));
      g.tick = 16200;
      g.fighters.forEach((f, i) => {
        f.stats = {
          dealt: 734.5 - 94 * i,
          hits: 68 - i * 7,
          biggest: 38.5,
          parries: i,
          pickups: 2,
        };
      });
      showResults(g, 0, false);
    });
    await p.waitForTimeout(650);
    await p.screenshot({ path: "test-results/results-six.png" });
  }
  await p.click("#back");
  await p.waitForSelector("#menu:visible");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
