import test from "node:test";
import assert from "node:assert/strict";
import { Game, bounds } from "../src/game.ts";

function duel(hero) {
  const game = new Game(hero);
  const [a, b] = game.fighters;
  function step(...keys) {
    game.step(new Set(keys), new Set());
  }
  function wait(n) {
    for (let i = 0; i < n; i++) step();
  }
  return { game, a, b, step, wait };
}
test("Bobbo fires across the stage and blinks", () => {
  const { a, b, step, wait } = duel(2);
  step("special");
  wait(30);
  assert.equal(b.damage, 12);
  const x = a.x;
  step("right", "special");
  assert.equal(a.x - x, 145);
});
test("Thiccel glides and can switch back only after cooldown", () => {
  const { a, step, wait, game } = duel(3);
  step("down", "special");
  assert.ok(a.owl);
  wait(15);
  step("down", "special");
  assert.ok(a.owl);
  a.y = 300;
  a.vy = -12;
  a.air = 0;
  a.ground = -1;
  step("jump");
  assert.equal(a.vy, -2.4);
  wait(80);
  step("special");
  wait(2);
  assert.equal(game.shots[0].kind, "feather");
  wait(25);
  step("down", "special");
  assert.ok(!a.owl);
});
for (const hero of [2, 3])
  test(
    "hero " + hero + " spends full charge, hits behind and respawns correctly",
    () => {
      const { a, b, step, wait } = duel(hero);
      a.meter = 100;
      b.x = a.x - 140;
      step("ult");
      assert.equal(a.meter, 0);
      wait(16);
      assert.ok(b.damage >= 32);
      a.x = bounds.side + 100;
      step();
      assert.equal(a.hero, hero);
      assert.equal(a.lives, 2);
    },
  );
