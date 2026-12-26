import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game.ts";
function setup() {
  const g = new Game(),
    a = g.fighters[0];
  const step = (...k) => g.step(new Set(k), new Set());
  return { a, step };
}
test("a short hop stays below the platform while holding jump clears it", () => {
  for (const held of [true, false]) {
    const { a, step } = setup();
    step("jump");
    let top = 0;
    for (let i = 0; i < 42; i++) {
      held ? step("jump") : step();
      top = Math.max(top, a.y);
    }
    assert.equal(top > 119, held);
  }
});
test("fast fall ends on landing and an air dodge can reverse it", () => {
  const { a, step } = setup();
  a.y = 95;
  a.ground = -1;
  step("down");
  assert.equal(a.vy, -20);
  step("up", "left", "dodge");
  assert.ok(a.vx < 0 && a.vy > 0 && !a.fast);
  for (let i = 0; i < 65; i++) step();
  assert.ok(a.ground >= 0 && !a.fast);
});
test("six frame queue remembers a released direction but expires on a long wait", () => {
  for (const cd of [6, 7]) {
    const { a, step } = setup();
    a.cd = cd;
    step("special", "right");
    for (let i = 1; i < cd; i++) step();
    assert.equal(a.action, cd === 6 ? "dash" : "");
  }
});
