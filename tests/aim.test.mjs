import test from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  comboPairs,
  lightMoves,
  comboMove,
  finishContact,
} from "../src/game.ts";

function chain(i = 0) {
  const hero = i === 8 ? 3 : i;
  const g = new Game(hero),
    [a, b] = g.fighters;
  a.owl = i === 8;
  const step = (...k) => g.step(new Set(k), new Set());
  for (const strike of lightMoves(hero, a.owl).slice(0, 2)) {
    step("hit");
    for (let j = 1; j < strike.duration; j++) step();
  }
  return { g, a, b, step };
}
const directions = [
  ["left"],
  ["right"],
  ["up"],
  ["down"],
  ["up", "left"],
  ["up", "right"],
  ["down", "left"],
  ["down", "right"],
];
for (const [i, [, move]] of comboPairs.entries()) {
  test(
    move.id + " and both alternate routes aim in all eight directions",
    () => {
      for (const keys of directions) {
        const dx =
          Number(keys.includes("right")) - Number(keys.includes("left"));
        const dy = Number(keys.includes("up")) - Number(keys.includes("down"));
        const len = Math.hypot(dx, dy);
        for (const [key, name] of [
          ["hit", move.id],
          ["special", "volley"],
          ["heavy", "breaker"],
        ]) {
          const { g, a, b, step } = chain(i);
          step(
            key,
            ...keys,
            ...(dy > 0 ? ["wPress"] : dy < 0 ? ["descend"] : []),
          );
          assert.equal(a.action, name);
          const spec = comboMove(name);
          for (let j = 1; j < spec.wind; j++) step();
          assert.equal(a.jumpBuffer, 0);
          if (key === "special") {
            const shot = g.shots[0];
            assert.equal(shot.kind, name);
            assert.ok(Math.abs(shot.d - dx / len) < 1e-6);
            assert.ok(Math.abs(shot.vy / 15 - dy / len) < 1e-6);
          } else {
            assert.ok(finishContact(a, (dx * 70) / len, (dy * 70) / len, spec));
            assert.ok(
              !finishContact(a, (-dx * 70) / len, (-dy * 70) / len, spec),
            );
          }
        }
      }
    },
  );
}

test("early up-left input locks through recovery and fires a projectile that launches up-left", () => {
  const g = new Game(),
    [a, b] = g.fighters;
  const step = (...k) => g.step(new Set(k), new Set());
  step("hit");
  for (let j = 1; j < 14; j++) step();
  step("hit");
  for (let j = 1; j < 6; j++) step();
  step("up", "left", "special");
  for (let j = 0; j < 20 && !g.shots.length; j++) step();
  assert.equal(a.action, "volley");
  b.x = a.x - 118;
  b.y = a.y + 118;
  b.ground = -1;
  for (let j = 0; j < 10 && !b.damage; j++) step();
  assert.ok(b.damage > 0 && b.vx < 0 && b.vy > 0);
});
test("late up selects third jab finisher and W does not jump", () => {
  const { a, step } = chain(2);
  step("hit");
  step("up", "wPress");
  assert.equal(a.move, "prism");
  assert.equal(a.finishPitch, Math.PI / 2);
  for (let i = 0; i < 8; i++) step();
  assert.equal(a.ground, 0);
});
test("downward finish hits a lower platform without dropping caster", () => {
  const { a, b, step } = chain(2);
  Object.assign(a, { x: 0, ground: 2, y: 119 });
  b.x = 0;
  step("hit", "down", "descend");
  for (let j = 0; j < 9; j++) step();
  assert.equal(a.ground, 2);
  assert.ok(b.damage > 0);
});
