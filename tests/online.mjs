import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:5183/";
const errors = [];
const browsers = [];
async function open(link) {
  const browser = await chromium.launch({
    channel: "msedge",
    args: [
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
    ],
  });
  browsers.push(browser);
  const p = await browser.newPage({ viewport: { width: 1088, height: 612 } });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().split("#")[0]);
  });
  await p.goto(link);
  await p.waitForSelector("#online:enabled");
  return p;
}
let a, b;
try {
  a = await open(url);
  await a.screenshot({ path: "test-results/four.png" });
  await a.click("#online");
  await a.click("#create");
  await a.waitForSelector("#invite:visible");
  const code = await a.innerText("#roomCode");
  assert.match(code, /^[A-F0-9]{12}$/);
  await a.selectOption("#count", "1");
  await a.click("[data-map=farm]");
  b = await open(url + "#rum=" + code);
  await b.click("#join");
  await b.waitForSelector("#ready:enabled");
  await b.waitForSelector("[data-map=farm][aria-pressed=true]");
  await a.click("[data-map=ship]");
  await b.waitForSelector("[data-map=ship][aria-pressed=true]");
  await b.locator("#roster button").nth(1).click();
  assert.match(await b.textContent("#details"), /Magtackling/);
  await b.screenshot({ path: "test-results/phille.png" });
  await b.click("#ready");
  await a.waitForSelector("#ready:enabled");
  assert.equal(await b.inputValue("#count"), "1");
  assert.equal(await b.getAttribute("[data-map=ship]", "aria-pressed"), "true");
  assert.ok(await b.isDisabled("[data-map=farm]"));
  assert.match(await a.innerText("#peer"), /Phille/);
  assert.equal(await b.locator("#roster button:disabled").count(), 8);
  await a.screenshot({ path: "test-results/lobby.png" });
  await a.click("#ready");
  await b.waitForSelector("#lobby", { state: "hidden" });
  await Promise.all([a, b].map((p) => p.waitForSelector("#countdown.go")));
  console.log("Direct connection, character and life settings OK");
  await b.evaluate(() => {
    const ctx = document.querySelector("#effects").getContext("2d");
    const draw = ctx.ellipse.bind(ctx);
    ctx.ellipse = (x, y, w, h, ...rest) => {
      if (x === 0 && y === 0 && w === 9 && h === 9 && ctx.shadowBlur === 14)
        document.body.dataset.volley = "yes";
      draw(x, y, w, h, ...rest);
    };
  });
  for (let i = 0; i < 2; i++) {
    await a.keyboard.press("j", { delay: 70 });
    await a.waitForTimeout(210);
  }
  await a.keyboard.down("d");
  await a.keyboard.down("w");
  await a.keyboard.press("k", { delay: 80 });
  await a.keyboard.up("w");
  await a.keyboard.up("d");
  await b.waitForSelector("body[data-volley=yes]");
  console.log("Guest rendered host's diagonal combo projectile");
  await a.evaluate(() => {
    const ctx = document.querySelector("#effects").getContext("2d");
    const draw = ctx.arc.bind(ctx);
    ctx.arc = (x, y, r, ...args) => {
      if (r === 129) document.body.dataset.launch = "yes";
      draw(x, y, r, ...args);
    };
  });
  await b.keyboard.down("KeyW");
  await b.keyboard.press("KeyJ", { delay: 95 });
  await b.keyboard.up("KeyW");
  await a.waitForSelector("body[data-launch=yes]");
  await b.keyboard.down("KeyA");
  await b.waitForTimeout(1000);
  await b.keyboard.up("KeyA");
  await b.keyboard.press("KeyJ", { delay: 95 });
  await b.waitForTimeout(240);
  await a.screenshot({ path: "test-results/peer.png" });
  await b.keyboard.down("KeyD");
  await Promise.all(
    [a, b].map((p) => p.waitForSelector("#overlay:not([hidden])")),
  );
  await b.keyboard.up("KeyD");
  assert.equal(await a.textContent("#message"), "Bobban vinner!");
  assert.equal(await b.textContent("#message"), "Bobban vinner!");
  console.log("Guest input reached host and results match");
  const totals = (p) => p.locator(".damageTotal strong").allTextContents();
  assert.deepEqual(await totals(a), await totals(b));
  await b.click("#again");
  await a.waitForFunction(() =>
    document.querySelector("#voteStatus").textContent.includes("1 av 2"),
  );
  await a.click("#again");
  await Promise.all([a, b].map((p) => p.waitForSelector("#countdown.go")));
  await b.keyboard.down("KeyD");
  await Promise.all(
    [a, b].map((p) => p.waitForSelector("#overlay.results:not([hidden])")),
  );
  await b.keyboard.up("KeyD");
  assert.deepEqual(await totals(b), ["0 %", "0 %"]);
  console.log("Rematch votes, shared damage totals and reset OK");
  await b.click("#back");
  await b.waitForSelector("#ready:enabled");
  await a.click("#roster button:nth-child(3)");
  await b.click("#roster button:nth-child(4)");
  await a.waitForFunction(() =>
    document.querySelector("#peer").textContent.includes("Thiccel"),
  );
  await b.screenshot({ path: "test-results/thiccel.png" });
  assert.match(await b.textContent("#details"), /Byt form/);
  await b.click("#ready");
  await a.click("#ready");
  await b.waitForSelector("#lobby", { state: "hidden" });
  await Promise.all([a, b].map((p) => p.waitForSelector("#countdown.go")));
  for (const page of [a, b])
    await page.evaluate(() => {
      const ctx = document.querySelector("#effects").getContext("2d"),
        draw = ctx.fillText.bind(ctx);
      ctx.fillText = (label, ...args) => {
        if (/\d+ ms/.test(String(label))) document.body.dataset.ping = "yes";
        if (String(label).startsWith("Uggla"))
          document.body.dataset.owl = "yes";
        draw(label, ...args);
      };
    });
  await b.waitForTimeout(550);
  await b.keyboard.down("s");
  await b.keyboard.down("k");
  await b.waitForTimeout(220);
  await b.keyboard.up("k");
  await b.keyboard.up("s");
  for (const page of [a, b]) await page.waitForSelector("body[data-owl=yes]");
  await a.screenshot({ path: "test-results/owl.png" });
  await b.screenshot({ path: "test-results/rematch.png" });
  assert.deepEqual(errors, []);
  for (const page of [a, b]) await page.waitForSelector("body[data-ping=yes]");
  console.log("Rematch and latency display OK");
  await a.close();
  await b.waitForSelector("#lobby", { state: "visible" });
  console.log("Host disconnect returned guest to lobby");
} catch (e) {
  for (const p of [a, b])
    if (p)
      console.log(
        await p
          .locator("#status")
          .textContent({ timeout: 1500 })
          .catch(() => "-"),
      );
  throw e;
} finally {
  await Promise.all(browsers.map((b) => b.close()));
}
