import test from "node:test";
import assert from "node:assert/strict";
import { Game, heavyMove } from "../src/game.ts";

function match(hero, owl = false) {
  const g = new Game(hero),
    [a, b] = g.fighters;
  a.owl = owl;
  const step = (...inputs) => g.step(new Set(inputs), new Set());
  return { g, a, b, step };
}
for (const [id, form] of [
  "daggers",
  "axe",
  "hammer",
  "bite",
  "gust",
].entries()) {
  test(form + " hits only after windup, freezes on impact and recovers", () => {
    const { a, b, step } = match(Math.min(id, 3), id === 4);
    const move = heavyMove(a);
    b.x = a.x + move.reach - 5;
    step("heavy");
    for (let n = 1; n < move.wind - 1; n++) step();
    assert.equal(b.damage, 0);
    step();
    assert.equal(b.damage, move.damage);
    assert.ok(b.impact > 0);
    const x = b.x;
    while (b.impact) step();
    assert.equal(b.x, x);
    step("hit");
    assert.equal(a.action, "heavy");
    assert.ok(b.x > x);
    for (let n = 1; n < move.recovery; n++) step();
    assert.equal(a.anim, 0);
  });
}
test("a pounce arcs while a dive turns downward and neither uses dash", () => {
  for (const owl of [true, false]) {
    const { a, b, step } = match(3, owl);
    b.x = a.x + (owl ? 95 : 170);
    step("right", "special");
    assert.equal(a.action, owl ? "dive" : "pounce");
    for (let i = 0; i < 6; i++) step();
    assert.ok(a.vy > 0);
    step();
    assert.ok(owl ? a.vy < 0 : a.vy > 0);
    for (let i = 0; i < 18; i++) step();
    assert.ok(b.damage > 0);
  }
});
test("a heavy blocked on impact loses its remaining animation", () => {
  const { g, a, b } = match(1);
  b.x = a.x + 70;
  for (let n = 0; n < heavyMove(a).wind; n++)
    g.step(new Set(["heavy"]), new Set(["shield"]));
  assert.equal(b.damage, 0);
  assert.equal(a.anim, 0);
  assert.ok(a.stun > 0);
});
test("backstab, airborne predator, resonance and resistance", () => {
  for (const hero of [0, 2, 3]) {
    const { g, a, b } = match(hero);
    b.dir = 1;
    a.y = 50;
    a.vy = -2;
    g.hit(a, b, 10, 5);
    assert.equal(b.damage, [12, 0, 10, 13][hero]);
    if (hero === 2) {
      g.hit(a, b, 10, 5);
      g.hit(a, b, 10, 5);
      assert.equal(b.damage, 35);
    }
  }
  const { g, a, b } = match(0);
  b.damage = 100;
  g.hit(a, b, 10, 10);
  assert.ok(b.vx < 10 * (1 + 110 / 89) * 0.88);
});
test("nova suspends movement before detonation", () => {
  const { a, b, step } = match(2);
  a.meter = 100;
  step("ult");
  while (a.wind > 7) step();
  b.vy = 10;
  step();
  assert.equal(b.y, 0);
});
