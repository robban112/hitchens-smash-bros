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

test("S drops one platform on tap, and stops at the main floor on hold", () => {
  for (const hold of [true, false]) {
    const { a, step } = setup();
    Object.assign(a, { x: 0, y: 595, ground: 11 });
    step("down", "descend");
    for (let i = 0; i < 110; i++) hold ? step("down", "descend") : step();
    assert.equal(a.y, hold ? 0 : 357);
    assert.equal(a.ground, hold ? 0 : 7);
  }
});
test("W jumps twice, while directional attacks take priority", () => {
  const { a, step } = setup();
  step("up", "wHeld", "wPress");
  for (let i = 0; i < 10; i++) step("up", "wHeld");
  assert.ok(a.y > 60);
  step();
  step("up", "wHeld", "wPress");
  for (let i = 0; i < 4; i++) step();
  assert.equal(a.air, 0);
  assert.ok(a.vy > 0);
  for (const up of [true, false]) {
    const { a, step } = setup();
    Object.assign(a, { x: 0, y: 357, ground: 7 });
    if (up) step("up", "wHeld", "wPress");
    else step("down", "descend");
    step(up ? "up" : "down", "hit");
    for (let i = 0; i < 4; i++) step();
    assert.equal(a.action, up ? "upper" : "sweep");
    assert.equal(a.y, 357);
  }
});
test("third block disables even held guard for five seconds, including parries", () => {
  const g = new Game(),
    [a, b] = g.fighters;
  const step = (hold = true) =>
    g.step(new Set(), new Set(hold ? ["shield"] : []));
  for (let i = 0; i < 3; i++) {
    step(false);
    step();
    assert.equal(b.blocking, true);
    g.hit(a, b, 20, 7);
    assert.equal(b.damage, 0);
    assert.equal(b.blocks, 2 - i);
  }
  assert.equal(b.blocking, false);
  assert.equal(b.shieldCooldown, 300);
  g.hit(a, b, 10, 5);
  assert.ok(b.damage > 0);
  for (let i = 0; i < 299; i++) step();
  assert.equal(b.shieldCooldown, 1);
  assert.equal(b.blocking, false);
  step();
  assert.equal(b.blocks, 3);
  assert.equal(b.blocking, true);
});
