import test from "node:test";
import assert from "node:assert/strict";
import { Game, heavyMove } from "../src/game.ts";
function match(id) {
  const lines = [],
    g = new Game(id, 3, (_, s) => lines.push(s)),
    [a, b] = g.fighters;
  const step = (...k) => g.step(new Set(k), new Set());
  const wait = (n) => {
    while (n--) step();
  };
  return { a, b, g, lines, step, wait };
}
for (const [id, move] of [
  [4, "car"],
  [5, "festival"],
  [6, "grave"],
  [7, "storm"],
]) {
  test(move + " uses a full meter and lands once", () => {
    const { a, b, lines, step, wait } = match(id);
    b.x = a.x + 190;
    step("ult");
    step();
    assert.ok(!lines.includes("AH"));
    a.meter = 100;
    step("ult");
    assert.equal(a.action, move);
    assert.equal(a.meter, 0);
    wait(37);
    assert.ok(b.damage > 25 && b.damage < 48);
    assert.equal(lines.includes("AH"), id === 6);
  });
  test(move + " has finite stats on every light and heavy", () => {
    const { a, b, step, wait } = match(id);
    b.x = a.x + 55;
    step("hit");
    wait(12);
    assert.ok(b.damage > 0);
    wait(40);
    step("heavy");
    wait(heavyMove(a).wind);
    assert.ok(Number.isFinite(a.vx + b.vx));
  });
}
test("Hitchen reverses a melee strike", () => {
  const { a, b, g, step } = match(4);
  step("special", "down");
  g.hit(b, a, 14, 9);
  assert.equal(a.damage, 0);
  assert.equal(b.damage, 14);
  assert.ok(b.stun > 0);
});
test("Thiccel carries horizontal momentum across forms", () => {
  const { a, step } = match(3);
  a.vx = 9;
  step("down", "special");
  assert.equal(a.vx, 9);
  assert.ok(a.shiftFx);
});
test("Bobbo splits an orb and can reflect shots", () => {
  const { a, b, g, step, wait } = match(2);
  step("special");
  for (let i = 0; i < 24; i++) step("special");
  step("heavy", "special");
  for (let i = 0; i < 23; i++) step("special");
  assert.equal(g.shots.length, 3);
  g.shots = [{ x: a.x + 10, y: 32, d: -1, f: b, kind: "knife" }];
  a.reflect = 10;
  wait(1);
  assert.equal(g.shots[0].f, a);
});
test("Phille spends three drinks on a powered heavy", () => {
  const { a, step, wait } = match(1);
  for (let n = 0; n < 3; n++) {
    step("down", "special");
    wait(70);
  }
  assert.equal(a.rage, 3);
  step("heavy");
  assert.ok(a.chargedStrike);
  assert.equal(a.rage, 0);
});
test("tech requires shield timing on a hard landing", () => {
  const { a, step } = match(0);
  Object.assign(a, { ground: -1, y: 5, vy: -9, stun: 20 });
  step("shield");
  assert.equal(a.stun, 0);
  assert.ok(a.inv > 0);
});
test("a heavy leaves a longer punish window than a dagger", () => {
  const { a, b, g } = match(0);
  b.blocking = true;
  a.move = "heavy";
  g.hit(a, b, 20, 15);
  assert.equal(a.stun, 32);
});

test("Thiccel can bypass form cooldown only on a confirmed pounce", () => {
  for (const confirm of [0, 5]) {
    const { a, step } = match(3);
    Object.assign(a, { morph: 45, move: "pounce", cd: 10, confirm });
    step("down", "special");
    assert.equal(a.owl, !!confirm);
  }
});

test("Sebbe's lightning echoes at range and his return consumes the totem", () => {
  const { a, b, step, wait } = match(7);
  step("down", "special");
  assert.equal(a.totem, 360);
  const x = a.x;
  b.x = x + 60;
  a.x = 300;
  wait(64);
  step("special");
  wait(12);
  assert.equal(b.damage, 12);
  wait(32);
  step("left", "special");
  assert.equal(a.x, x);
  assert.equal(a.totem, 0);
});
test("overlapping pulses hit once, expire and never shock allies", () => {
  const { g } = match(7);
  g.setup([7, 0, 1, 2].map((hero) => ({ hero, cpu: false, level: 0 })));
  const [a, b, c, d] = g.fighters;
  b.x = c.x = a.x + 45;
  d.x = 490;
  const tick = (...keys) =>
    g.advance(g.fighters.map((_, i) => new Set(i ? [] : keys)));
  tick("down", "special");
  for (let i = 0; i < 64; i++) tick();
  tick("special");
  for (let i = 0; i < 30; i++) tick();
  assert.equal(b.damage, 12);
  assert.equal(c.damage, 0);
  assert.equal(d.damage, 0);
  for (let i = 0; i < 300; i++) tick();
  assert.equal(a.totem, 0);
});
