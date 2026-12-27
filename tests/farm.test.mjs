import test from "node:test";
import assert from "node:assert/strict";
import { Game, wheel, floors } from "../src/game.ts";
function setup() {
  const g = new Game();
  g.stage = "farm";
  g.practice = true;
  const f = g.fighters[0],
    j = g.platforms.length - wheel.seats;
  const [x, , y] = g.platforms[j];
  Object.assign(f, { ground: j, x, y });
  return { g, f, j, step: (...keys) => g.step(new Set(keys), new Set()) };
}
test("a full revolution carries riders and pickups without affecting other matches", () => {
  const { g, f, j, step } = setup();
  const other = new Game();
  g.drop = [0, 0, 1, j + 1];
  for (let i = 0; i < wheel.period; i++) {
    step();
    const [x, , y] = g.platforms[j];
    assert.equal(f.ground, j);
    assert.ok(Math.abs(f.x - x) < 0.001);
    assert.equal(f.y, y);
    assert.equal(g.drop[0], g.platforms[j + 1][0]);
    assert.equal(g.drop[1], g.platforms[j + 1][2] + 32);
  }
  assert.equal(other.platforms, floors);
});
test("jumping or dropping detaches from the wheel", () => {
  for (const key of ["jump", "descend"]) {
    const { g, f, j, step } = setup();
    for (let n = 0; n < 6; n++) step(key);
    assert.equal(f.ground, -1);
    assert.equal(f.y > g.platforms[j][2], key === "jump");
  }
});

test("rigging carries passengers and pickups through a full swing", () => {
  for (let j = 1; j <= 6; j++) {
    const { g, f, step } = setup();
    g.stage = "ship";
    const [x, , y] = g.platforms[j];
    Object.assign(f, { x, y, ground: j });
    const support = j === 1 ? 2 : 1;
    g.drop = [0, 0, 1, support];
    for (let t = 0; t < 720; t++) {
      step();
      assert.equal(f.ground, j);
      assert.equal(g.drop[1], g.platforms[support][2] + 32);
      assert.ok(Math.abs(f.x - g.platforms[j][0]) < 0.001);
      assert.equal(f.y, g.platforms[j][2]);
    }
  }
});
