import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1088, height: 612 } });
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
try {
  await p.goto(process.argv[2] || "http://127.0.0.1:5183/");
  await p.waitForSelector("#start:enabled");
  await p.click("#shaman");
  await p.screenshot({ path: "test-results/sebbe-menu.png" });
  await p.selectOption("#mode", { label: "Träning" });
  for (const id of [
    "shaman",
    "pal",
    "bar",
    "death",
    "cat",
    "mage",
    "rogue",
    "tank",
  ]) {
    await p.click("#" + id);
    await p.click("#start");
    await p.waitForSelector("#training");
    await p.selectOption("#speed", "0");
    await p.click("#resetLab");
    await p.check("#boxes");
    await p.keyboard.press("j");
    await p.click("#nextFrame");
    await p.waitForFunction(() =>
      document.querySelector("#stats").textContent.startsWith("Bild 1 "),
    );
    await p.selectOption("#speed", "1");
    await p.waitForTimeout(600);
    await p.keyboard.press("l", { delay: 70 });
    await p.waitForTimeout(1150);
    await p.click("#resetLab");
    await p.uncheck("#boxes");
    if (id === "shaman") {
      await p.keyboard.down("s");
      await p.keyboard.press("k", { delay: 70 });
      await p.keyboard.up("s");
      await p.keyboard.down("a");
      await p.waitForTimeout(1250);
      await p.keyboard.up("a");
    }
    await p.keyboard.press("q", { delay: 60 });
    await p.waitForTimeout(id === "shaman" ? 495 : 280);
    await p.screenshot({ path: "test-results/lab-" + id + ".png" });
    await p.keyboard.press("Escape");
    await p.click("#back");
    console.log(id, "ok");
    if (process.argv.includes("--sebbe")) break;
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
