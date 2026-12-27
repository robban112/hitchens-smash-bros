import test from "node:test";
import assert from "node:assert/strict";
import { Game, bounds } from "../src/game.ts";

function teams(size = 3, lives = 1) {
  const game = new Game(0, lives);
  game.setup(
    Array.from({ length: size * 2 }, (_, i) => ({
      hero: i % 4,
      cpu: i > 0,
      level: i % 4,
      connected: i === 0,
      ready: true,
    })),
  );
  return game;
}
for (const size of [2, 3]) {
  test(size + "v" + size + " ends only when one team runs out of lives", () => {
    const g = teams(size);
    assert.equal(new Set(g.fighters.map((f) => f.x)).size, size * 2);
    for (let i = 1; i < 2 * size; i += 2) {
      g.fighters[i].x = bounds.side + 100;
      g.advance([]);
      assert.equal(g.over, i === size * 2 - 1);
    }
    assert.equal(g.fighters.filter((f) => !f.lives).length, size);
  });
}
test("a teammate cannot block or take a heavy intended for multiple enemies", () => {
  const g = teams(),
    [a, b, c, d] = g.fighters;
  b.x = d.x = a.x + 65;
  c.x = a.x + 35;
  const keys = g.fighters.map(() => new Set());
  keys[0].add("heavy");
  keys[2].add("shield");
  for (let i = 0; i < 16; i++) g.advance(keys);
  assert.equal(c.damage, 0);
  assert.equal(a.stun, 0);
  assert.ok(b.damage > 0 && d.damage > 0);
});
test("projectiles pass through teammates and eliminated players", () => {
  const g = teams(),
    [a, b, c, d] = g.fighters;
  b.lives = 0;
  b.x = c.x = a.x + 15;
  d.x = a.x + 120;
  g.shots.push({ f: a, x: a.x, y: 32, d: 1, kind: "bolt" });
  for (let n = 0; n < 6; n++) g.advance(g.fighters.map(() => new Set()));
  assert.equal(b.damage + c.damage, 0);
  assert.equal(d.damage, 12);
});
test("a bot targets a living opponent and follows its own difficulty", () => {
  const g = teams(),
    [a, b, c, d] = g.fighters;
  b.lives = 0;
  d.x = c.x - 42;
  a.x = c.x + 8;
  g.tick = 11;
  g.seats[2].level = 1;
  assert.ok(g.bot(2).has("hit"));
  g.seats[2].level = 0;
  assert.ok(!g.bot(2).has("hit"));
  d.x = c.x - 130;
  assert.ok(g.bot(2).has("left"));
});

test("free-for-all keeps three rival identities across respawns and ends at one survivor", () => {
  const g = teams(2, 2);
  g.setup(g.seats.slice(0, 3));
  const [a, b, c] = g.fighters;
  const step = () => g.advance(g.fighters.map(() => new Set()));
  assert.equal(new Set(g.fighters.map((f) => f.x)).size, 3);
  for (const f of g.fighters) assert.equal(g.enemies(f).length, 2);
  c.x = bounds.side + 100;
  step();
  assert.equal(c.team, 2);
  assert.equal(c.x, 0);
  for (const f of [a, b]) {
    for (let i = 0; i < 2; i++) {
      while (f.respawn && !g.over) step();
      f.x = bounds.side + 100;
      step();
    }
    assert.equal(g.over, f === b);
  }
  assert.equal(c.lives, 1);
});
