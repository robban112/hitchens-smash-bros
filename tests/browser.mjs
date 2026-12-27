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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await page.waitForSelector("#start:enabled", { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/menu.png" });
  await page.click("#tank");
  assert.equal(
    await page.locator("#soloRatings meter").first().getAttribute("value"),
    "10",
  );
  await page.click("#localP2");
  await page.click("#shaman");
  assert.match(await page.textContent("#localP1"), /Phille/);
  assert.match(await page.textContent("#localP2"), /Sebbe/);
  assert.equal(await page.inputValue("#opponent"), "7");
  await page.screenshot({ path: "test-results/local-pick.png" });
  await page.selectOption("#opponent", { label: "Erik" });
  await page.evaluate(() => {
    const ctx = document.querySelector("#effects").getContext("2d");
    const draw = ctx.fillText.bind(ctx);
    window.hud = new Set();
    ctx.fillText = (label, ...args) => {
      window.hud.add(label);
      draw(label, ...args);
    };
  });
  await page.click("#start");
  await page.waitForSelector("#countdown.go");
  await page.waitForFunction(() =>
    ["PHILLE", "ERIK"].every((name) =>
      [...window.hud].some((s) => s.startsWith(name)),
    ),
  );
  assert.equal(await page.isVisible("#local"), false);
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
  await page.selectOption("#mode", { index: 4 });
  await page.selectOption("#stocks", "1");
  await page.click("#rogue");
  await page.click("#start");
  await page.waitForSelector("#countdown.go");
  await page.keyboard.down("KeyD");
  await page.keyboard.press("Space");
  await page.waitForTimeout(100);
  await page.keyboard.up("KeyD");
  await page.screenshot({ path: "test-results/dodge.png" });
  await page.waitForTimeout(350);
  await page.keyboard.press("KeyW");
  await page.waitForTimeout(185);
  await page.keyboard.press("KeyW");
  await page.waitForTimeout(105);
  await page.screenshot({ path: "test-results/jump.png" });
  await page.keyboard.down("KeyK");
  await page.waitForTimeout(135);
  await page.screenshot({ path: "test-results/special.png" });
  await page.keyboard.up("KeyK");
  await page.evaluate(() => {
    const ctx = document.querySelector("#effects").getContext("2d");
    const draw = ctx.fillText.bind(ctx);
    ctx.fillText = (label, ...args) => {
      if (label === "BOOM!") document.body.dataset.blast = "yes";
      draw(label, ...args);
    };
  });
  await page.keyboard.down("KeyA");
  await page.waitForSelector('body[data-blast="yes"]', { timeout: 10000 });
  await page.screenshot({ path: "test-results/blast.png" });
  await page.waitForSelector("#again", { timeout: 5000 });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
