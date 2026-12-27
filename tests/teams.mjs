import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:5183/";
const browser = await chromium.launch({
  channel: "msedge",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
async function open(hash = "") {
  const p = await browser.newPage({ viewport: { width: 1088, height: 612 } });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await p.goto(url + hash);
  await p.waitForSelector("#online:enabled");
  return p;
}
const full = process.argv.includes("--full");
try {
  const ffa = process.argv.includes("--ffa");
  if (ffa) {
    const host = await open();
    await host.click("#online");
    await host.selectOption("#format", "ffa");
    await host.click("#create");
    await host.selectOption("#count", "1");
    assert.equal(await host.locator("#teams .seat").count(), 3);
    await host.getByLabel("P3 spelartyp").selectOption({ index: 1 });
    await host.getByLabel("P3 nivå").selectOption({ index: 3 });
    await host.getByLabel("P3 spelartyp").selectOption({ index: 0 });
    const players = [host];
    for (const i of [1, 2]) {
      await host.waitForSelector("#invite:visible");
      const p = await open("#rum=" + (await host.innerText("#roomCode")));
      players.push(p);
      await p.click("#join");
      await p.waitForSelector("#ready:enabled");
      assert.match(await p.innerText("#peer"), /Alla mot alla/i);
      await p.click("#ready");
    }
    await host.click("#ready");
    for (const p of players)
      await p.waitForSelector("#lobby", { state: "hidden" });
    await host.waitForSelector("#countdown.go");
    await host.waitForTimeout(800);
    await host.keyboard.down("a");
    await host.waitForTimeout(2700);
    assert.equal(await host.isVisible("#overlay"), false);
    await players[1].keyboard.down("d");
    for (const p of players) {
      await p.waitForSelector("#overlay:not([hidden])");
      assert.match(await p.textContent("#message"), /^P3 .* vinner!/);
    }
    await host.keyboard.up("a");
    await players[1].keyboard.up("d");
    await host.click("#back");
    for (const p of players.slice(1)) await p.click("#ready");
    await host.click("#ready");
    for (const p of players)
      await p.waitForSelector("#lobby", { state: "hidden" });
    console.log("1v1v1 human slots, P3 victory and rematch passed");
  }
  for (const size of ffa ? [] : full ? [3] : [2, 3]) {
    const host = await open();
    await host.click("#online");
    await host.selectOption("#format", String(size));
    await host.click("#create");
    await host.selectOption("#count", "1");
    assert.equal(await host.locator("#teams .seat").count(), size * 2);
    await host.getByLabel("R1 nivå").selectOption({ index: 3 });
    await host.getByLabel("R1 hjälte").selectOption({ index: 0 });
    if (size === 3)
      await host.getByLabel("R2 spelartyp").selectOption({ index: 0 });
    if (full)
      for (const id of ["R1", "B3", "R3"])
        await host.getByLabel(id + " spelartyp").selectOption({ index: 0 });
    const players = [host];
    for (const i of full ? [2, 3, 1, 4, 5] : size === 2 ? [2] : [2, 3]) {
      await host.waitForSelector("#invite:visible");
      const code = await host.innerText("#roomCode");
      assert.match(code, /^[A-F0-9]{12}$/);
      const guest = await open("#rum=" + code);
      players.push(guest);
      await guest.click("#join");
      await guest.waitForSelector("#ready:enabled");
      await guest.waitForSelector("#teams .seat");
      if (!full) assert.match(await guest.innerText("#teams"), /Expert/);
      await guest
        .locator("#roster button")
        .nth(i % 4)
        .click();
      await guest.click("#ready");
    }
    await host.waitForSelector("#ready:enabled");
    const layout = await host
      .locator("#teams .seat")
      .evaluateAll((cards) =>
        cards.map((c) => c.getBoundingClientRect().toJSON()),
      );
    assert.equal(layout.length, size * 2);
    assert.ok(
      layout.every(
        (c, i) =>
          c.top === layout[0].top &&
          c.left >= 0 &&
          c.right <= 1088 &&
          (!i || layout[i - 1].right < c.left),
      ),
    );
    await host.screenshot({ path: "test-results/team" + size + ".png" });
    for (const p of players)
      await p.evaluate(() => {
        const ctx = document.querySelector("#effects").getContext("2d"),
          draw = ctx.fillText.bind(ctx);
        window.labels = new Set();
        ctx.fillText = (label, ...args) => {
          window.labels.add(label);
          draw(label, ...args);
        };
      });
    await host.click("#ready");
    await Promise.all(
      players.map((p) =>
        p.waitForFunction(
          (n) => [...window.labels].some((s) => s.startsWith("R" + n + " ")),
          size,
        ),
      ),
    );
    await host.waitForSelector("#countdown.go");
    await players[1].keyboard.down("a");
    await host.waitForTimeout(1400);
    await host.screenshot({ path: "test-results/battle" + size + ".png" });
    await players[1].keyboard.up("a");
    assert.equal(
      await players[1].evaluate(() => window.labels.has("B2 • DU")),
      true,
    );
    if (size === 3)
      assert.equal(
        await players[2].evaluate(() => window.labels.has("R2 • DU")),
        true,
      );
    if (full) {
      for (const i of [2, 3, 5]) await players[i].keyboard.down("d");
      await Promise.all(
        players.map((p) => p.waitForSelector("#overlay:not([hidden])")),
      );
      for (const p of players)
        assert.equal(await p.textContent("#message"), "Blått lag vinner!");
      for (const i of [2, 3, 5]) await players[i].keyboard.up("d");
      await host.click("#back");
      for (const p of players.slice(1)) await p.click("#ready");
      await host.click("#ready");
      await Promise.all(
        players.map((p) => p.waitForSelector("#lobby", { state: "hidden" })),
      );
      console.log("Team results and rematch passed");
    }
    console.log(
      size + "v" + size + " passed with " + players.length + " humans",
    );
    await Promise.all(players.map((p) => p.close()));
  }
  if (!full && !ffa) {
    const solo = await open();
    await solo.click("#online");
    await solo.selectOption("#format", "3");
    await solo.click("#create");
    await solo.getByLabel("B2 spelartyp").selectOption({ index: 1 });
    await solo.click("#ready");
    await solo.waitForSelector("#lobby", { state: "hidden" });
    await solo.waitForTimeout(1000);
    console.log("Host with five bots passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
