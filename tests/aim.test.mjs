import test from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  comboPairs,
  finishKits,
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
          ["special", finishKits[i][0].id],
          ["heavy", finishKits[i][1].id],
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
            assert.equal(shot.kind, "volley");
            assert.equal(shot.style, i);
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
  assert.equal(a.action, "needle");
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

function release(i, route, prepare = () => {}) {
  const data = chain(i),
    { a, b, step } = data;
  const move = finishKits[i][route];
  prepare(data);
  step("right", route ? "heavy" : "special");
  for (let j = 1; j < move.wind; j++) step();
  return data;
}
test("ranged finishers apply marks, pull, drain and fire from the totem", () => {
  for (const i of [0, 3, 6]) {
    const { a, b, step } = release(i, 0, ({ a, b }) => {
      a.damage = 40;
      b.x = a.x + 149;
    });
    for (let n = 0; n < 12 && !b.damage; n++) step();
    assert.ok(b.damage > 0);
    if (i === 0) assert.equal(a.marks, 1);
    if (i === 3) assert.ok(b.vx < 0);
    if (i === 6) assert.equal(a.damage, 34);
  }
  assert.equal(
    release(7, 0, ({ a }) => {
      a.totem = 360;
    }).g.shots.length,
    2,
  );
  const spray = release(5, 0).g.shots;
  assert.equal(spray.length, 3);
  assert.ok(spray[1].vy > 0 && spray[2].vy < 0);
});
test("returning shield reverses and tracking feather bends toward target", () => {
  const disc = release(4, 0);
  for (let n = 0; n < 18; n++) disc.step();
  assert.equal(disc.g.shots[0].d, -1);
  const owl = release(8, 0);
  owl.b.y = 230;
  owl.b.ground = -1;
  for (let n = 0; n < 5; n++) owl.step();
  assert.ok(owl.g.shots[0].vy > 0);
});
test("comet pierces each target once and barrel splash reaches nearby opponents", () => {
  for (const i of [1, 2]) {
    const { a, g, b } = release(i, 0);
    b.x = a.x + 152;
    const other = { ...b, x: b.x + 112, stats: { ...b.stats } };
    g.fighters.push(other);
    for (let n = 0; n < 20; n++) g.advance([new Set(), new Set(), new Set()]);
    assert.ok(b.damage && other.damage);
    assert.equal(a.stats.hits, 2);
  }
});
test("heavy finishers apply individual effects on impact", () => {
  for (let i = 0; i < finishKits.length; i++) {
    const { a, b } = release(i, 1, ({ a, b }) => {
      b.x = a.x + 79;
      if (i === 0) {
        a.mark = 1;
        a.marks = 3;
        a.markTime = 90;
      }
      if (i === 2) {
        a.hasRune = true;
        a.runeTime = 200;
        a.runeX = 400;
      }
      if (i === 4) a.blocks = 1;
      if (i === 6) b.damage = 100;
    });
    assert.ok(b.damage > 0, finishKits[i][1].id);
    switch (i) {
      case 0:
        assert.equal(a.marks, 0);
        assert.equal(b.damage, 24);
        break;
      case 1:
        assert.ok(a.armor > 0);
        break;
      case 2:
        assert.equal(a.hasRune, false);
        break;
      case 3:
        assert.ok(a.vx < 0 && a.vy > 0);
        break;
      case 4:
        assert.equal(a.blocks, 2);
        break;
      case 5:
        assert.ok(a.vx < 0 && b.vy > Math.abs(b.vx));
        break;
      case 6:
        assert.equal(b.damage, 129);
        break;
      case 7:
        assert.ok(a.totem > 0);
        break;
      case 8:
        assert.ok(a.vy > 0 && !a.leapt && a.air);
        break;
    }
  }
});
