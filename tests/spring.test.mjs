import test from "node:test";
import assert from "node:assert/strict";
import { Game, lightMoves } from "../src/game.ts";
function setup(hero = 0, dir = 1) {
  const game = new Game(hero),
    [a, b] = game.fighters;
  a.dir = dir;
  a.x = 0;
  b.x = dir * 62;
  b.dir = -dir;
  const step = (...keys) => game.step(new Set(keys), new Set());
  const wait = (n) => {
    while (n--) step();
  };
  return { game, a, b, step, wait };
}
test("J + K accepts either press order, hits once and throws no knives", () => {
  for (const first of ["hit", "special", ""]) {
    const { game, a, b, step, wait } = setup();
    if (first) step(first);
    step("hit", "special");
    assert.equal(a.action, "wheel");
    wait(8);
    assert.ok(a.y > 0);
    assert.equal(b.damage, 14);
    wait(35);
    assert.equal(game.shots.length, 0);
    assert.equal(b.damage, 14);
    assert.equal(a.ground, 0);
  }
});
test("forward third light kicks in either facing and launches horizontally", () => {
  for (const dir of [-1, 1]) {
    const { a, b, step, wait } = setup(0, dir);
    step("hit");
    wait(5);
    step("hit");
    wait(12);
    assert.equal(a.lightIndex, 1);
    assert.equal(b.damage, 12);
    step(dir === 1 ? "right" : "left", "hit");
    assert.equal(a.action, "dropkick");
    wait(5);
    assert.equal(b.damage, 29);
    assert.ok(a.impact > 0);
    assert.ok(b.vx * dir > Math.abs(b.vy));
    wait(40);
    assert.equal(b.damage, 29);
  }
});
test("a forward tap during the third stab startup can still select the kick", () => {
  const { a, step, wait } = setup();
  for (let i = 0; i < 2; i++) {
    step("hit");
    wait(lightMoves(0)[i].duration);
  }
  step("hit");
  step("right");
  assert.equal(a.move, "dropkick");
});
test("shields stop the wheel and other heroes keep K", () => {
  const { game, a, b } = setup();
  for (let i = 0; i < 7; i++)
    game.step(new Set(["hit", "special"]), new Set(["shield"]));
  assert.ok(a.stun);
  assert.equal(b.blocks, 2);
  assert.equal(b.damage, 0);
  const mage = setup(2);
  mage.step("special", "hit");
  assert.equal(mage.a.action, "special");
});
