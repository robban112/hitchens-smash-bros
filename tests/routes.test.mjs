import test from "node:test";
import assert from "node:assert/strict";
import { Game, arc } from "../src/game.ts";

function match(id = 0) {
  const game = new Game(Math.min(3, id)),
    [a, b] = game.fighters;
  a.owl = id === 4;
  const step = (...k) => game.step(new Set(k), new Set());
  return { game, a, b, step };
}
for (const [id, name] of [
  "Bobban",
  "Phille",
  "Bobbo",
  "Panter",
  "Uggla",
].entries()) {
  test(name + " can confirm a launcher into a jumping up strike", () => {
    const { a, b, step } = match(id);
    b.x = a.x + 65;
    step("up", "hit");
    while (a.wind) step();
    assert.ok(b.vy > Math.abs(b.vx) * 5);
    const damage = b.damage;
    step("jump", "up", "hit");
    assert.equal(a.action, "juggle");
    while (a.wind) step("jump");
    assert.ok(b.damage > damage);
  });
}
test("a missed launcher retains its cooldown", () => {
  const { a, step } = match();
  step("up", "hit");
  while (a.wind) step();
  step("jump", "up", "hit");
  assert.equal(a.action, "upper");
  assert.equal(a.confirm, 0);
});
test("active sweeps catch a late arrival once", () => {
  const { a, b, step } = match();
  step("down", "hit");
  while (a.wind) step();
  assert.equal(b.damage, 0);
  b.x = a.x + 50;
  step();
  const damage = b.damage;
  assert.ok(damage > 0);
  while (a.active) step();
  assert.equal(b.damage, damage);
});
test("all eight directional strikes use distinct routes", () => {
  for (const [ground, key, name] of [
    [true, "right", "side"],
    [true, "up", "upper"],
    [true, "down", "sweep"],
    [false, "", "air"],
    [false, "right", "forward"],
    [false, "left", "back"],
    [false, "up", "juggle"],
    [false, "down", "spike"],
  ]) {
    const { a, step } = match();
    if (!ground) step("jump");
    step("hit", key);
    assert.equal(a.action, name);
    assert.ok(arc(a).frames >= 4);
  }
});
test("air spikes send opponents below the stage downward", () => {
  const { a, b, step } = match();
  Object.assign(a, { x: 680, y: 150, ground: -1 });
  Object.assign(b, { x: 725, y: 61, ground: -1 });
  step("down", "hit");
  while (a.wind) step();
  assert.ok(b.damage > 0 && b.vy < -10);
});
test("a confirmed dagger slash branches to a side special, a miss cannot", () => {
  for (const hit of [true, false]) {
    const { a, b, step } = match();
    if (hit) b.x = a.x + 60;
    step("hit");
    while (a.wind) step();
    step("right", "special");
    assert.equal(a.action, hit ? "dash" : "hit");
  }
});
test("heavy hitstop does not freeze unrelated teammates", () => {
  const g = new Game();
  g.setup([0, 1, 2, 3].map((hero) => ({ hero, cpu: false, level: 1 })));
  const [a, b, c] = g.fighters;
  b.x = a.x + 60;
  const keys = [new Set(["heavy"]), new Set(), new Set(["left"]), new Set()];
  for (let i = 0; i < 16; i++) g.advance(keys);
  const x = c.x,
    y = b.y;
  g.advance(keys);
  assert.equal(b.y, y);
  assert.ok(c.x < x && a.impact && b.impact);
});
