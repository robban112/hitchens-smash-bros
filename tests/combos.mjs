import { heavyMove, comboPairs, lightMoves, finishKits } from "../src/game.ts";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [i, id] of (process.argv.includes("--all")
    ? ["rogue", "tank", "mage", "cat", "pal", "bar", "death", "shaman", "owl"]
    : ["rogue", "tank", "mage", "cat", "owl"]
  ).entries()) {
    const big = i === 1;
    const page = await browser.newPage({
      viewport: { width: 1056, height: 594 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (process.argv.includes("--kits"))
      await page.addInitScript(() => {
        const play = AudioBufferSourceNode.prototype.start;
        window.rates = [];
        AudioBufferSourceNode.prototype.start = function (...args) {
          window.rates.push(this.playbackRate.value);
          return play.apply(this, args);
        };
      });
    await page.goto(process.argv[2] || "http://127.0.0.1:5183/");
    await page.waitForSelector("#start:enabled");
    if (!i) {
      await page.click("#help");
      await page.screenshot({ path: "test-results/controls.png" });
      await page.keyboard.press("Escape");
    }
    await page.selectOption("#mode", { index: 4 });
    await page.click("#" + (id === "owl" ? "cat" : id));
    await page.click("#start");
    await page.waitForSelector("#countdown.go");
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
    const press = async (keys, n) => {
      for (const key of keys) await page.keyboard.down(key);
      await advance(n);
      for (const key of keys) await page.keyboard.up(key);
    };
    if (process.argv.includes("--aim")) {
      await advance(42);
      const capture = async (name) =>
        page.screenshot({
          path: "test-results/aim-" + name + ".png",
          clip: { x: 110, y: 90, width: 800, height: 355 },
        });
      for (const [key, frames] of [
        ["k", 18],
        ["l", 18],
        ["j", 10],
      ]) {
        for (const light of lightMoves(0).slice(0, 2)) {
          await press(["j"], 2);
          await advance(light.duration - 2);
        }
        await press(["d", "w", key], frames);
        await capture(key);
        await advance(60);
      }
      await page.evaluate(() => {
        window.gamepad = {
          buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
          axes: [0, 0],
        };
        Object.defineProperty(navigator, "getGamepads", {
          value: () => [window.gamepad],
        });
      });
      for (const light of lightMoves(1).slice(0, 2)) {
        await page.evaluate(() => (window.gamepad.buttons[2].pressed = true));
        await advance(2);
        await page.evaluate(() => (window.gamepad.buttons[2].pressed = false));
        await advance(light.duration - 2);
      }
      await page.evaluate(() => {
        window.gamepad.axes = [-0.71, -0.71];
        window.gamepad.buttons[1].pressed = true;
      });
      await advance(19);
      await capture("pad");
      assert.deepEqual(errors, []);
      break;
    }
    if (id === "owl") {
      await press(["s", "k"], 3);
      await advance(12);
    }
    if (process.argv.includes("--kits")) {
      await advance(46);
      for (const [j, move] of finishKits[i].entries()) {
        for (const light of lightMoves(i === 8 ? 3 : i, i === 8).slice(0, 2)) {
          await press(["j"], 2);
          await advance(light.duration - 2);
        }
        await page.evaluate(() => (window.rates = []));
        await press(["d", j ? "l" : "k"], move.wind + (j ? 4 : 9));
        await page.screenshot({
          path: "test-results/" + move.id + ".png",
          clip: { x: 140, y: 155, width: 490, height: 260 },
        });
        assert.deepEqual(errors, []);
        const rates = await page.evaluate(() => window.rates);
        console.log(move.id, rates);
        assert.ok(rates.length >= 2, move.id);
        await advance(62);
      }
      await page.close();
      continue;
    }
    if (process.argv.includes("--all")) {
      const [chord, finish] = comboPairs[i];
      const capture = async (move) =>
        page.screenshot({
          path: "test-results/" + move.id + ".png",
          clip: { x: 130, y: 125, width: 580, height: 350 },
        });
      for (const light of lightMoves(i === 8 ? 3 : i, i === 8).slice(0, 2)) {
        await press(["j"], light.duration - 1);
        await advance(1);
      }
      await press(["d", "j"], finish.wind + 4);
      await capture(finish);
      await advance(50);
      await press(["j", "k"], chord.wind + 4);
      await capture(chord);
      assert.deepEqual(errors, []);
      await page.close();
      continue;
    }
    if (!i && process.argv.includes("--spring")) {
      const capture = async (name) =>
        page.screenshot({
          path: "test-results/spring-" + name + ".png",
          clip: { x: 150, y: 125, width: 580, height: 350 },
        });
      await press(["j"], 3);
      await capture("jab");
      await advance(10);
      await press(["j"], 6);
      await capture("lift");
      await advance(7);
      await press(["d", "j"], 10);
      await capture("kick");
      await advance(33);
      await press(["j", "k"], 13);
      await capture("wheel");
      await advance(34);
      assert.deepEqual(errors, []);
      break;
    }
    const wind = heavyMove({ hero: Math.min(i, 3), owl: i === 4 }).wind;
    await press(["l"], wind - 7);
    const shot = async (label) =>
      page.screenshot({
        path: "test-results/" + id + label + ".png",
        clip: { x: 120, y: 115, width: 480, height: 355 },
      });
    await shot("pull");
    await advance(8);
    await shot("impact");
    await advance(38);
    await press(["w", "j"], [8, 12, 10, 7, 8][i]);
    await shot("upper");
    await advance(30);
    await press(["w"], 8);
    await press(["s", "j"], [11, 15, 13, 10, 11][i]);
    await shot("spike");
    await advance(52);
    if (i >= 3) {
      await press(["d", "k"], i === 3 ? 12 : 8);
      await shot("flight");
      await advance(42);
    }
    if (i < 2) {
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
    } else {
      await press(["j"], 4);
      await shot("light");
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
