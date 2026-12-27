import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://127.0.0.1:5183/");
  await p.waitForSelector("#start:enabled");
  await p.selectOption("#mode", { index: 4 });
  await p.evaluate(() => {
    const c = document.querySelector("#effects").getContext("2d");
    const draw = c.fillText.bind(c);
    window.seen = [];
    c.fillText = (label, ...args) => {
      if (String(label).startsWith("Tillbaka") && !window.seen.includes(label))
        window.seen.push(label);
      if (window.seen.length === 3 && String(label) === "P1")
        window.fighterReturned = true;
      draw(label, ...args);
    };
  });
  await p.click("#start");
  for (const label of ["5", "4", "3", "2", "1", "GO!"]) {
    await p.waitForFunction(
      (label) => document.querySelector("#countdown").textContent === label,
      label,
    );
    if (label === "4" || label === "GO!")
      await p.screenshot({ path: "test-results/count-" + label[0] + ".png" });
  }
  await p.keyboard.down("a");
  await p.waitForFunction(() => window.seen.length > 0);
  await p.keyboard.up("a");
  await p.screenshot({ path: "test-results/respawn.png" });
  await p.waitForFunction(() => window.fighterReturned);
  assert.deepEqual(await p.evaluate(() => window.seen), [
    "Tillbaka om 3 s",
    "Tillbaka om 2 s",
    "Tillbaka om 1 s",
  ]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
