import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game.ts";
import { Prediction } from "../src/prediction.ts";

for (const ms of [30, 60, 100, 150])
  test("replay and reconcile at " + ms + " ms", () => {
    const g = new Game(),
      p = new Prediction(1, () => new Game()),
      f = g.fighters[1];
    const expected = new Game();
    const previous = () => g.fighters.map((f) => [...f.prev]);
    p.rebase(g, 0, previous(), 0);
    const lag = Math.round(ms * 0.06);
    const keys = (i) => (i <= 12 ? ["left"] : ["right"]);
    for (let i = 1; i <= 24; i++) {
      const ack = Math.max(0, i - lag);
      if (ack) g.advance([new Set(), new Set(keys(ack))]);
      p.push(keys(i));
      expected.advance([new Set(), new Set(keys(i))]);
      const before = JSON.stringify(g);
      p.rebase(g, ack, previous(), (i * 1000) / 60);
      assert.equal(p.visual(1, f, (i * 1000) / 60).x, expected.fighters[1].x);
      assert.equal(JSON.stringify(g), before);
    }
    f.x = 300;
    p.rebase(g, 24, previous(), 500);
    assert.equal(p.visual(1, f, 500).x, 300);
  });
test("remote smoothing skips teleports and local prediction stops during outages", () => {
  const g = new Game(),
    p = new Prediction(1, () => new Game()),
    [a, b] = g.fighters;
  const old = { ...a, x: a.x - 20 };
  p.rebase(g, 0, [[], []], 0, [old, b]);
  assert.equal(p.visual(0, a, 10).x, a.x - 14);
  a.x += 250;
  assert.equal(p.visual(0, a, 10), a);
  for (let i = 0; i < 20; i++) p.push(["left"]);
  assert.equal(p.visual(1, b, 100), b);
});
