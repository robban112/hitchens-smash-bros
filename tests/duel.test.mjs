import test from "node:test";
import assert from "node:assert/strict";
import { Game, floors, bounds, lightMoves, heroStats } from "../src/game.ts";
test("jump and drop through elevated platforms", () => {
  const g = new Game(),
    f = g.fighters[0];
  f.x = 0;
  const step = (...k) => g.step(new Set(k), new Set());
  step("jump");
  for (let i = 0; i < 34; i++) step(...(i < 10 ? ["jump"] : []));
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
    if (!n) for (let i = 0; i < 180; i++) g.step(new Set(), new Set());
    f.x = bounds.side + 1;
    g.step(new Set());
    assert.equal(f.lives, n);
    assert.equal(f.respawn, n ? 180 : 0);
    assert.equal(g.over, !n);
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
    const airSpeed = heroStats[f.hero].jump + 2 - 0.55;
    assert.equal(f.vy, airSpeed);
    assert.ok(f.flip > 0);
    step();
    step("jump");
    assert.ok(f.vy < airSpeed);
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

test("a hit cancels a pending heavy strike and prevents immediate retaliation", () => {
  const g = new Game(),
    [a, b] = g.fighters;
  b.x = a.x + 50;
  for (let i = 0; i < 3; i++) g.step(new Set(["hit"]), new Set(["heavy"]));
  assert.equal(b.wind, 0);
  assert.equal(b.stun, 20);
  for (let i = 0; i < 19; i++) g.step(new Set(), new Set(["hit"]));
  assert.equal(a.damage, 0);
  assert.equal(b.wind, 0);
  g.step(new Set(), new Set(["hit"]));
  assert.ok(b.wind > 0);
});
test("held shield staggers the attacker, allowing the blocker to punish", () => {
  const g = new Game(),
    [a, b] = g.fighters;
  b.x = a.x + 50;
  for (let i = 0; i < 9; i++)
    g.step(new Set(i >= 6 ? ["hit"] : []), new Set(["shield"]));
  assert.equal(a.stun, 14);
  assert.equal(b.damage, 0);
  assert.equal(b.blocks, 2);
  for (let i = 0; i < lightMoves(b.hero)[0].wind; i++)
    g.step(new Set(["hit"]), new Set(["hit"]));
  assert.ok(a.damage > 0);
  assert.equal(b.damage, 0);
});
test("contact-frame parry works from either side", () => {
  for (const index of [0, 1]) {
    const g = new Game(Boolean(index)),
      a = g.fighters[index],
      b = g.fighters[1 - index];
    b.x = a.x + 50 * a.dir;
    for (let t = 0; t < 3; t++) {
      const pair = [new Set(["hit"]), new Set(t === 2 ? ["shield"] : [])];
      if (index) pair.reverse();
      g.step(...pair);
    }
    assert.equal(a.stun, 40);
    assert.equal(b.damage, 0);
  }
});
test("an exhausted shield or a grab leaves the defender vulnerable", () => {
  for (const grab of [true, false]) {
    const g = new Game(),
      [a, b] = g.fighters;
    b.blocking = true;
    b.blocks = grab ? 3 : 0;
    g.hit(a, b, 10, 7, grab);
    assert.equal(a.stun, 0);
    assert.ok(b.stun > 0);
    assert.equal(b.blocking, false);
  }
});

for (const big of [false, true]) {
  test(
    (big ? "Phille" : "Bobban") +
      " can link buffered taps into a full launcher",
    () => {
      const g = new Game(big),
        [a, b] = g.fighters;
      b.x = a.x + 65;
      const step = (...k) => g.step(new Set(k), new Set());
      step("hit");
      for (let i = 0; i < (big ? 3 : 4); i++) {
        assert.equal(a.lightIndex, i);
        while (a.wind) step();
        assert.ok(b.stun > 0);
        if (!a.lightWindow) break;
        step("hit");
        while (a.cd > 1) step();
        step();
      }
      assert.equal(b.damage, big ? 40 : 33);
      assert.ok(b.vx > 10);
    },
  );
}
test("holding light does not repeat and a delayed press starts over", () => {
  const g = new Game(),
    f = g.fighters[0];
  for (let i = 0; i < 60; i++) g.step(new Set(["hit"]), new Set());
  assert.equal(f.anim, 0);
  g.step(new Set(), new Set());
  g.step(new Set(["hit"]), new Set());
  assert.equal(f.lightIndex, 0);
});
test("blocking the opener clears a queued follow-up", () => {
  const g = new Game(),
    [a, b] = g.fighters;
  b.x = a.x + 60;
  for (let i = 0; i < 3; i++)
    g.step(new Set(i === 1 ? [] : ["hit"]), new Set(["shield"]));
  assert.ok(a.stun > 0);
  assert.equal(a.lightWindow, 0);
  assert.equal(a.queuedLight, false);
});

test("a missed swing, a clean hit and a shield clash have distinct audio cues", () => {
  for (const result of ["miss", "hit", "block"]) {
    const cues = [],
      g = new Game(),
      [a, b] = g.fighters;
    g.sound = (_, kind) => cues.push(kind);
    g.emit = (_, label) => {
      if (label === "Block!") cues.push("block");
    };
    if (result !== "miss") b.x = a.x + 55;
    for (let i = 0; i < 10; i++)
      g.step(
        new Set(i === 7 ? ["hit"] : []),
        new Set(result === "block" ? ["shield"] : []),
      );
    assert.deepEqual(cues, result === "miss" ? ["swing"] : ["swing", result]);
  }
});

test("both fighters can jump back from beyond the old side and lower limits", () => {
  for (const big of [false, true])
    for (const side of [-1, 1]) {
      const g = new Game(big),
        f = g.fighters[0];
      Object.assign(f, {
        x: side * 870,
        y: -225,
        ground: -1,
        vy: -15,
        vx: side * 6,
      });
      for (let i = 0; i < 80 && f.ground < 0; i++) {
        const keys = new Set([side < 0 ? "right" : "left"]);
        if (!i) keys.add("jump");
        g.step(keys, new Set());
      }
      assert.equal(f.lives, 3);
      assert.equal(f.ground, 0);
    }
});
test("a recovery special can follow an air jump from deep below the arena", () => {
  const g = new Game(true),
    f = g.fighters[0];
  Object.assign(f, { x: 950, y: -380, ground: -1, vy: -16 });
  for (let i = 0; i < 120 && f.ground < 0; i++) {
    const keys = new Set(["left"]);
    if (!i) keys.add("jump");
    if (i === 32) {
      keys.add("up");
      keys.add("special");
    }
    g.step(keys, new Set());
  }
  assert.equal(f.lives, 3);
  assert.ok(f.ground >= 0 && f.y === floors[f.ground][2]);
});

test("countdown locks both sides for five seconds and unlocks on GO!", () => {
  const g = new Game();
  g.startCountdown();
  const [a, b] = g.fighters;
  const x = a.x;
  for (let i = 0; i < 300; i++) {
    assert.equal(g.announcement, String(5 - Math.floor(i / 60)));
    g.step(new Set(["right", "hit"]));
    assert.equal(a.x, x);
    assert.equal(a.anim, 0);
    assert.equal(b.anim, 0);
  }
  assert.equal(g.announcement, "GO!");
  g.step(new Set(["right"]), new Set());
  assert.ok(a.x > x);
  for (let i = 0; i < 42; i++) g.step(new Set(), new Set());
  assert.equal(g.announcement, "");
});
test("absent fighters cannot act, be targeted or collect items, including simultaneous KOs", () => {
  const g = new Game();
  const [a, b] = g.fighters;
  const step = () => g.step(new Set(["hit", "right"]), new Set(["hit"]));
  a.x = b.x = bounds.side + 100;
  step();
  assert.equal(g.over, false);
  const x = a.x;
  g.drop = [x, 32, 1];
  for (let i = 180; i > 0; i--) {
    assert.equal(a.respawn, i);
    assert.equal(g.enemies(a).length, 0);
    step();
    assert.equal(a.x, x);
    assert.equal(a.anim, 0);
    assert.equal(a.inv, 104);
    assert.equal(g.drop.length, 3);
  }
  assert.equal(g.enemies(a)[0], b);
  step();
  assert.equal(g.drop.length, 0);
});

test("damage extends the combo window by one frame per 25%, capped at six", () => {
  for (const damage of [0, 24, 25, 50, 75, 100, 125, 150, 300]) {
    const g = new Game();
    const [a, b] = g.fighters;
    b.damage = damage;
    const light = lightMoves(0)[0];
    g.hit(a, b, light.damage, light.power, false, light);
    assert.equal(b.stun, 20 + Math.min(6, Math.floor(damage / 25)));
    assert.equal(b.stunLength, b.stun);
    assert.equal(b.launch, 5);
  }
});
test("high damage leaves shield and parry punishment unchanged", () => {
  for (const parry of [0, 1]) {
    const g = new Game();
    const [a, b] = g.fighters;
    a.damage = b.damage = 150;
    b.blocking = true;
    b.parry = parry;
    g.hit(a, b, 6, 1.55, false, lightMoves(0)[0]);
    assert.equal(a.stun, parry ? 40 : 14);
    assert.equal(b.stun, 0);
  }
});

test("a delayed second jab links at high damage but leaves a gap at zero", () => {
  for (const damage of [0, 100, 150]) {
    const g = new Game();
    const [a, b] = g.fighters;
    a.x = 0;
    b.x = 52;
    b.damage = damage;
    for (let frame = 0; frame < 25; frame++)
      g.step(new Set(frame === 0 || frame === 21 ? ["hit"] : []), new Set());
    assert.equal(b.damage, damage + 12);
    assert.equal(b.chain, damage ? 2 : 1);
  }
});

test("every champion can recover from beyond the former side and bottom limits", () => {
  for (let hero = 0; hero < 8; hero++)
    for (const side of [-1, 1]) {
      const g = new Game(hero),
        f = g.fighters[0];
      Object.assign(f, {
        x: side * 1150,
        y: -450,
        ground: -1,
        vy: -15,
        vx: side * 6,
      });
      for (let i = 0; i < 140 && f.ground < 0; i++) {
        const keys = new Set([side < 0 ? "right" : "left"]);
        if (!i) keys.add("jump");
        if (i === 32) {
          keys.add("up");
          keys.add("special");
        }
        g.step(keys, new Set());
      }
      assert.equal(f.lives, 3);
      assert.ok(f.ground >= 0);
    }
});
test("a launch above the old ceiling survives until the new limit", () => {
  const g = new Game(),
    f = g.fighters[0];
  Object.assign(f, { y: 1150, ground: -1, vy: 9 });
  g.step(new Set(), new Set());
  assert.equal(f.lives, 3);
  f.y = bounds.top;
  g.step(new Set(), new Set());
  assert.equal(f.lives, 2);
});
