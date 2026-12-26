import test from "node:test";
import assert from "node:assert/strict";
import { Game, floors } from "../src/game.ts";
test("jump and drop through elevated platforms", () => {
  const g = new Game(),
    f = g.fighters[0];
  f.x = 0;
  const step = (...k) => g.step(new Set(k), new Set());
  step("jump");
  for (let i = 0; i < 34; i++) step();
  assert.equal(f.y, 119);
  step("down", "jump");
  for (let i = 0; i < 28; i++) step();
  assert.equal(f.y, 0);
  assert.equal(new Set(floors.map((a) => a[2])).size, 6);
});
test("ringout preserves charge, reset damage and ends last stock", () => {
  const g = new Game(false, 2),
    f = g.fighters[0];
  f.meter = 100;
  f.damage = 77;
  for (let n of [1, 0]) {
    f.x = 900;
    g.step(new Set());
    assert.equal(f.lives, n);
    assert.equal(f.meter, 100);
    assert.equal(f.damage, 0);
  }
});
test("charged golf swing hits harder", () => {
  function speed(n) {
    let g = new Game(),
      [f, o] = g.fighters;
    f.meter = 100;
    o.x = f.x + 70;
    for (let i = 0; i < n + 3; i++)
      g.step(new Set(i < n ? ["ult"] : []), new Set());
    return o.vx;
  }
  assert.ok(speed(60) > speed(5) && speed(5) > 0);
});
test("all pickups activate and crown respects starting lives", () => {
  for (let a = 0; a < 10; a++) {
    let g = new Game(),
      f = g.fighters[0];
    g.drop = [f.x, 32, a];
    g.step(new Set());
    if (a === 9) {
      assert.ok(g.drop.length);
      f.lives--;
      g.step(new Set());
      assert.equal(f.lives, 3);
    }
    assert.equal(g.drop.length, 0);
  }
});
test("bot can finish a duel", () => {
  let g = new Game(false, 1);
  for (let n = 0; n < 3600; n++) g.step(new Set());
  assert.equal(g.fighters[0].lives, 0);
});

test("both fighters jump again in midair, no third jump until landing", () => {
  for (const big of [false, true]) {
    const g = new Game(big),
      f = g.fighters[0];
    const step = (...k) => g.step(new Set(k), new Set());
    step("jump");
    for (let i = 0; i < 14; i++) step("jump");
    assert.equal(f.air, 1);
    step();
    step("jump");
    assert.ok(f.vy > 14 && f.flip > 0);
    step();
    step("jump");
    assert.ok(f.vy < 14);
    for (let i = 0; i < 70; i++) step();
    assert.equal(f.air, 1);
  }
});
test("jump pressed during the last frames of a windup is buffered", () => {
  const g = new Game(),
    f = g.fighters[0];
  g.step(new Set(["hit"]));
  g.step(new Set(["jumpPress"]));
  for (let i = 0; i < 4; i++) g.step(new Set());
  assert.ok(f.y > 0);
});
