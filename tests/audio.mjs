import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination && !window.rec) {
        const dst = this.context.createMediaStreamDestination();
        connect.call(this, dst);
        window.ctx = this.context;
        window.loops = 0;
        window.sounds = 0;
        window.parts = [];
        window.rec = new MediaRecorder(dst.stream);
        window.rec.ondataavailable = (e) => window.parts.push(e.data);
      }
      return connect.call(this, node, ...args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.loops++;
      else window.sounds++;
      return start.apply(this, args);
    };
  });
  await page.goto(process.argv[2] || "http://127.0.0.1:5182/");
  await page.click("#start");
  await page.waitForSelector("#countdown.go");
  await page.waitForFunction(
    () => window.loops === 1 && window.ctx.state === "running",
    null,
    { timeout: 10000 },
  );
  await page.evaluate(() => window.rec.start());
  await page.keyboard.down("j");
  await page.keyboard.press("k");
  await page.keyboard.up("j");
  await page.waitForTimeout(720);
  await page.keyboard.press("j");
  await page.waitForTimeout(235);
  await page.keyboard.press("j");
  await page.waitForTimeout(235);
  await page.keyboard.down("d");
  await page.keyboard.press("j");
  await page.keyboard.up("d");
  await page.waitForTimeout(650);
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(460);
  await page.keyboard.up("KeyD");
  for (let key of ["j", "j", "j", "j", "k", "l", "k", "j", "j", "j", "j"]) {
    await page.keyboard.press(key, { delay: 90 });
    await page.waitForTimeout(175);
  }
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => ctx.state === "suspended");
  await page.locator("#music").fill("37");
  await page.click("#resume");
  await page.waitForFunction(() => ctx.state === "running");
  await page.waitForTimeout(600);
  const capture = await page.evaluate(async () => {
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    return {
      loops,
      sounds,
      volume: localStorage.getItem("kolosseum.music"),
      bytes: Array.from(new Uint8Array(await new Blob(parts).arrayBuffer())),
    };
  });
  assert.equal(capture.volume, "37");
  assert.equal(capture.loops, 1);
  assert.ok(capture.sounds >= 5);
  assert.deepEqual(errors, []);
  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/battle.webm", Buffer.from(capture.bytes));
  console.log("Loops", capture.loops, "Effects", capture.sounds);
} finally {
  await browser.close();
}
