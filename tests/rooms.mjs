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
async function open(code = "") {
  const p = await browser.newPage({ viewport: { width: 1088, height: 612 } });
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(url + (code ? "#rum=" + code : ""));
  if (code) {
    await p.click("#join");
    await p.waitForSelector("#ready:enabled");
    assert.ok(await p.isDisabled("#roomFormat"));
  } else {
    await p.click("#online");
    await p.screenshot({ path: "test-results/entry.png" });
    await p.click("#create");
    await p.waitForSelector("#invite:visible");
  }
  return p;
}
try {
  const h = await open(),
    code = await h.innerText("#roomCode"),
    g = await open(code);
  assert.equal(await g.locator("dialog[open]").count(), 0);
  assert.ok(await g.isVisible("#menu"));
  await g.locator("#roster button").nth(2).click();
  await h.waitForFunction(() =>
    document.querySelector("#connected").textContent.includes("Bobbo"),
  );
  assert.equal(await g.locator("#soloRatings meter").count(), 5);
  assert.equal(
    await g.locator("#soloRatings meter").first().getAttribute("value"),
    "5",
  );
  await g.locator("#roster button").nth(7).click();
  await g.click("#toggleTeams");
  assert.match(await g.innerText("#details"), /Åsktotem/);
  await g.screenshot({ path: "test-results/sebbe-room.png" });
  await g.click("#toggleTeams");
  await g.click("#ready");
  await h.waitForSelector("#ready:enabled");
  await h.selectOption("#roomFormat", "2");
  await g.waitForSelector('.seat[data-seat="3"]');
  assert.equal(await g.innerText("#ready"), "Redo");
  assert.match(await h.innerText('[data-seat="1"]'), /Sebbe/i);
  await h.getByLabel("R1 plats").selectOption({ index: 1 });
  await g.waitForFunction(() =>
    document.querySelector("#peer").textContent.includes("B2"),
  );
  await h.selectOption("#count", "5");
  await h.getByLabel("R2 spelartyp").selectOption({ index: 0 });
  await h.waitForSelector("#invite:visible");
  assert.equal(await h.innerText("#roomCode"), code);
  const third = await open(code);
  assert.equal(await third.inputValue("#count"), "5");
  assert.ok(await h.locator('#roomFormat option[value="1"]').isDisabled());
  await h.waitForFunction(
    () => document.querySelectorAll("#connected .person").length === 3,
  );
  assert.equal(await h.locator("#teams canvas").count(), 4);
  await h.screenshot({ path: "test-results/room.png" });
  for (const mode of ["3", "ffa"]) {
    await h.selectOption("#roomFormat", mode);
    for (const p of [g, third])
      await p.waitForFunction(
        (m) => document.querySelector("#roomFormat").value === m,
        mode,
      );
  }
  await g.click("#ready");
  await third.click("#ready");
  await h.click("#ready");
  for (const p of [g, third])
    await p.waitForSelector("#lobby", { state: "hidden" });
  await g.keyboard.down("s");
  await g.keyboard.press("k", { delay: 80 });
  await g.keyboard.up("s");
  await h.waitForTimeout(420);
  await h.keyboard.press("Escape");
  await h.click("#back");
  for (const p of [g, third]) await p.waitForSelector("#ready:enabled");
  await h.selectOption("#roomFormat", "2");
  await g.waitForSelector('.seat[data-seat="3"]');
  assert.equal(await h.innerText("#roomCode"), code);
  assert.deepEqual(errors, []);
  console.log(
    "Shared invite, settings, reassignment, 4 formats, start and host return passed",
  );
} finally {
  await browser.close();
}
