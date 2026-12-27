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
  const stage = process.argv[3] || "farm";
  await p.click("[data-map=" + stage + "]");
  await p.selectOption("#mode", { index: 4 });
  await p.screenshot({ path: "test-results/" + stage + "-menu.png" });
  await p.click("#start");
  await p.waitForSelector("#menu", { state: "hidden" });
  await p.waitForSelector("#countdown.go");
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "test-results/" + stage + ".png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
