import test from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  heroStats,
  lightMoves,
  heavyMove,
  arc,
  floors,
} from "../src/game.ts";
test("all heroes can jump to the next layer and run at their rated pace", () => {
  for (const [hero, stats] of heroStats.entries()) {
    const g = new Game(hero),
      a = g.fighters[0];
    for (const rating of [
      stats.mobility,
      stats.leap,
      stats.weight,
      stats.strength,
      stats.speed,
    ])
      assert.ok(rating >= 1 && rating <= 10);
    for (let i = 0; i < 20; i++) g.step(new Set(["right"]), new Set());
    assert.ok(Math.abs(a.vx - stats.run) < 0.001);
    a.x = a.vx = 0;
    for (let i = 0; i < 42; i++) g.step(new Set(["jump"]), new Set());
    assert.equal(a.y, floors[2][2]);
  }
});
test("strength increases launch speed and weight resists knockback for equal hits", () => {
  function launch(hero, target) {
    const g = new Game(hero),
      [a, b] = g.fighters;
    b.hero = target;
    g.hit(a, b, 10, 10);
    return Math.hypot(b.vx, b.vy);
  }
  assert.ok(launch(6, 2) > launch(5, 2));
  assert.ok(launch(2, 3) > launch(2, 4));
});
test("weapon timing scales with attack speed across lights, heavies and directional moves", () => {
  const fast = new Game(3).fighters[0],
    slow = new Game(1).fighters[0];
  fast.action = slow.action = "upper";
  assert.ok(lightMoves(3)[0].duration < lightMoves(1)[0].duration);
  assert.ok(heavyMove(fast).wind < heavyMove(slow).wind);
  assert.ok(arc(fast).rest < arc(slow).rest);
});
