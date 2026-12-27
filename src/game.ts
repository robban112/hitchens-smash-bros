export const bounds = { side: 1100, bottom: -410, top: 1110 };
export const floors = [
  [0, 1100, 0],
  [-380, 210, 119],
  [0, 205, 119],
  [380, 210, 119],
  [-198, 218, 238],
  [198, 218, 238],
  [-370, 182, 357],
  [0, 194, 357],
  [370, 182, 357],
  [-190, 215, 476],
  [190, 215, 476],
  [0, 252, 595],
];
export const wheel = { radius: 174, height: 217, seats: 6, period: 900 };
export const wheelAngle = (tick: number) =>
  (-2 * Math.PI * (tick % wheel.period)) / wheel.period;
export function farmFloors(tick: number) {
  return [
    floors[0],
    [-400, 188, 119],
    [400, 188, 119],
    [-365, 162, 253],
    [365, 162, 253],
    ...Array.from({ length: wheel.seats }, (_, i) => {
      const a = wheelAngle(tick) + (i * 2 * Math.PI) / wheel.seats;
      return [
        wheel.radius * Math.cos(a),
        144,
        wheel.height + wheel.radius * Math.sin(a),
      ];
    }),
  ];
}
export type StageId = "arena" | "farm" | "ship";
export function shipFloors(tick: number) {
  const phase = (tick * Math.PI) / 180;
  const hoist = 60 * Math.sin(phase);
  const swing = 112 * Math.sin(phase * 0.5);
  return [
    floors[0],
    [-400, 188, 155 + hoist],
    [400, 188, 155 - hoist],
    [swing, 204, 117 + 18 * Math.cos(phase)],
    [-218, 176, 278 - hoist * 0.48],
    [218, 176, 278 + hoist * 0.48],
    [-swing, 168, 398 + 18 * Math.sin(phase)],
  ];
}
export type Keys = Set<string>;
// Timing is in 60 Hz simulation frames. The last strike launches the opponent.
const dagger = [
  { motion: "cut", wind: 3, duration: 14, damage: 6, power: 1.55, reach: 90 },
  {
    motion: "reverse",
    wind: 4,
    duration: 15,
    damage: 6,
    power: 1.65,
    reach: 96,
  },
  { motion: "stab", wind: 5, duration: 16, damage: 8, power: 1.85, reach: 112 },
  { motion: "spin", wind: 8, duration: 30, damage: 13, power: 12, reach: 122 },
];
const axe = [
  {
    motion: "sweep",
    wind: 7,
    duration: 20,
    damage: 10,
    power: 1.65,
    reach: 110,
  },
  {
    motion: "lift",
    wind: 8,
    duration: 22,
    damage: 12,
    power: 1.85,
    reach: 117,
  },
  { motion: "chop", wind: 11, duration: 37, damage: 18, power: 16, reach: 125 },
];
const staff = [
  { ...axe[0], motion: "stab", damage: 8 },
  axe[1],
  { ...dagger[3], reach: 142 },
];
const claws = [
  { ...dagger[0], duration: 11 },
  { ...dagger[1], duration: 12 },
  { ...dagger[3], motion: "lift", wind: 5 },
];
const wings = [
  { ...claws[0], reach: 104 },
  { ...claws[1], reach: 108 },
  { ...claws[2], motion: "stab", power: 10, reach: 127 },
];
// Ratings use a 1–10 scale. The panther and owl share Thiccel's base stats.
export const heroStats = [
  { weight: 3, strength: 4, speed: 9, lift: -1 }, // Bobban
  { weight: 10, strength: 10, speed: 2, lift: 1 }, // Phille
  { weight: 5, strength: 6, speed: 6, lift: 2 }, // Bobbo
  { weight: 1, strength: 5, speed: 10, lift: 0 }, // Thiccel
  { weight: 9, strength: 8, speed: 4, lift: -1 }, // Hitchen
  { weight: 4, strength: 3, speed: 8, lift: -1 }, // Ralle
  { weight: 8, strength: 9, speed: 5, lift: 1 }, // Erik
  { weight: 6, strength: 7, speed: 7, lift: 2 }, // Sebbe
].map((stats) => {
  const mobility = 11 - stats.weight;
  const leap = mobility + stats.lift;
  return {
    ...stats,
    mobility,
    leap,
    run: 4.25 + 0.35 * mobility,
    jump: 12 + 0.16 * leap,
    force: 1 + (stats.strength - 6) * 0.022,
    resistance: 1 + (stats.weight - 5) * 0.025,
    timing: 1 + (6 - stats.speed) * 0.035,
  };
});
const heroFrames = (frames: number, id: number) =>
  Math.max(1, Math.round(frames * heroStats[id === 8 ? 3 : id].timing));
const heavies = [
  { wind: 16, recovery: 19, reach: 132, height: 88, damage: 20, power: 15 },
  { wind: 29, recovery: 33, reach: 173, height: 75, damage: 31, power: 22 },
  { wind: 24, recovery: 27, reach: 220, height: 158, damage: 25, power: 17 },
  { wind: 19, recovery: 23, reach: 105, height: 84, damage: 26, power: 17 },
  { wind: 22, recovery: 27, reach: 147, height: 91, damage: 24, power: 17 },
  { wind: 14, recovery: 21, reach: 173, height: 83, damage: 16, power: 14 },
  { wind: 24, recovery: 28, reach: 180, height: 119, damage: 26, power: 20 },
  { wind: 21, recovery: 26, reach: 167, height: 105, damage: 23, power: 18 },
  { wind: 18, recovery: 21, reach: 250, height: 94, damage: 11, power: 19 },
].map((h, i) => ({
  ...h,
  wind: heroFrames(h.wind, i),
  recovery: heroFrames(h.recovery, i),
}));
export function heavyMove(f: Fighter) {
  return heavies[f.owl ? 8 : f.hero];
}
const chains = [
  [
    { ...dagger[0], motion: "stab" },
    { ...dagger[1], motion: "lift" },
    dagger[2],
    dagger[3],
  ],
  axe,
  staff,
  claws,
  [axe[0], dagger[2], axe[2]],
  [dagger[0], claws[1], { ...dagger[3], reach: 146 }],
  [axe[0], axe[1], { ...axe[2], reach: 159 }],
  [
    { ...dagger[2], reach: 112 },
    { ...axe[1], duration: 18, damage: 9, reach: 125 },
    { ...dagger[3], reach: 144, power: 14, damage: 15 },
  ],
  wings,
].map((moves, i) =>
  moves.map((m) => ({
    ...m,
    wind: heroFrames(m.wind, i),
    duration: heroFrames(m.duration, i),
  })),
);
export function lightMoves(hero: boolean | number, owl = false) {
  return chains[owl ? 8 : +hero];
}
type Strike = (typeof dagger)[number];
export function fighter(hero: number | boolean, side: number, lives: number) {
  return {
    hero: +hero,
    team: side < 0 ? 0 : 1,
    big: +hero === 1,
    owl: false,
    morph: 0,
    totem: 0,
    totemX: 0,
    totemY: 0,
    leapt: false,
    spells: 0,
    mark: -1,
    marks: 0,
    markTime: 0,
    rage: 0,
    armor: 0,
    reflect: 0,
    tech: 0,
    techLock: 0,
    carry: 0,
    hasRune: false,
    runeX: 0,
    runeY: 0,
    runeTime: 0,
    gravity: 0,
    shiftFx: 0,
    chargedStrike: false,
    impact: 0,
    landing: 0,
    x: side * 195,
    y: 0,
    dir: -side,
    vx: 0,
    vy: 0,
    ground: 0,
    air: 1,
    rose: false,
    active: 0,
    age: 0,
    struck: 0,
    confirm: 0,
    airFacing: 0,
    jumpBuffer: 0,
    hopWindow: 0,
    fast: false,
    command: "",
    buffer: 0,
    aim: 0,
    vertical: 0,
    finishPitch: 0,
    aimed: false,
    flip: 0,
    damage: 0,
    lives,
    respawn: 0,
    stats: { dealt: 0, hits: 0, biggest: 0, parries: 0, pickups: 0 },
    meter: 0,
    stun: 0,
    stunLength: 0,
    launch: 0,
    chain: 0,
    lightIndex: -1,
    lightWindow: 0,
    queuedLight: false,
    inv: 0,
    cd: 0,
    charge: 0,
    action: "",
    anim: 0,
    blocks: 3,
    shieldCooldown: 0,
    jumpDelay: 0,
    dropDelay: 0,
    blocking: false,
    prev: new Set<string>(),
    wind: 0,
    move: "",
    roll: 0,
    hang: 0,
    used: false,
    parry: 0,
    boost: 0,
    giant: 0,
    ghost: 0,
    wings: 0,
    barrel: false,
  };
}
export type Fighter = ReturnType<typeof fighter>;
// Arc angles in degrees, measured upward from the fighter's facing direction.
// The renderer and simulation sample the same stroke over its active frames.
const arcs: Record<string, number[]> = {
  side: [5, 4, 13, 105, 14, -20, 10, 7, 23],
  sweep: [6, 5, 14, 92, -14, -32, 7, 5, 58],
  upper: [6, 5, 15, 107, 14, 108, 9, 10, 84],
  air: [4, 7, 14, 88, 44, -248, 7, 6, 46],
  forward: [6, 5, 16, 108, 32, -32, 11, 10, 27],
  back: [7, 4, 18, 97, 145, 207, 13, 12, 22],
  juggle: [4, 5, 12, 98, 24, 138, 7, 8, 82],
  spike: [9, 5, 22, 106, -50, -117, 14, 14, -78],
};
export function arc(f: Fighter) {
  const row = arcs[f.action];
  if (!row) return;
  const [wind, frames, rest, length, from, to, damage, power, angle] = row;
  const id = f.owl ? 8 : f.hero;
  return {
    wind: heroFrames(wind + [0, 4, 2, -1, 3, 0, 2, 1, 0][id], id),
    frames,
    rest: heroFrames(rest + [0, 5, 2, 0, 3, 0, 3, 1, 1][id], id),
    length: length + [0, 22, 27, -6, 10, 18, 24, 17, 9][id],
    from,
    to,
    damage: damage + [0, 4, 1, 1, 2, 0, 3, 1, -1][id],
    power,
    angle,
  };
}
export function arcAngle(
  a: NonNullable<ReturnType<typeof arc>>,
  frame: number,
) {
  return (
    ((a.from +
      (a.to - a.from) * Math.min(1, Math.max(0, frame / (a.frames - 1)))) *
      Math.PI) /
    180
  );
}
function contact(
  f: Fighter,
  o: Fighter,
  a: NonNullable<ReturnType<typeof arc>>,
) {
  const dx = (o.x - f.x) * f.dir,
    dy = o.y - f.y,
    scale = f.giant ? 2 : 1;
  // Sample between adjacent ticks to cover fast sweeps without tunnelling.
  for (let j = 0; j <= 4; j++) {
    const r = arcAngle(a, f.age - j / 4);
    for (const fraction of [0.28, 0.57, 0.82, 1]) {
      const x = Math.cos(r) * fraction * a.length * scale,
        y = (42 + Math.sin(r) * fraction * a.length) * scale;
      if (
        Math.hypot(dx - x, Math.max(0, dy - y, y - dy - (o.giant ? 150 : 76))) <
        27 * scale
      )
        return true;
    }
  }
  return false;
}
// Startup, contact and recovery use the same timeline on host and renderer.
function combo(
  id: string,
  wind: number,
  active: number,
  duration: number,
  reach: number,
  height: number,
  damage: number,
  power: number,
  angle: number,
  travel = 0,
  lift = 0,
  radial = false,
) {
  return {
    id,
    wind,
    active,
    duration,
    reach,
    height,
    damage,
    power,
    angle,
    travel,
    lift,
    radial,
  };
}
export const comboPairs = [
  [
    combo("wheel", 6, 16, 34, 92, 92, 14, 12, 61, 6, 7, true),
    combo("dropkick", 6, 9, 32, 94, 68, 17, 16, 19, 9, 5),
  ],
  [
    combo("quake", 15, 6, 46, 171, 58, 21, 15, 76),
    combo("keg", 10, 10, 42, 106, 81, 22, 19, 27, 8),
  ],
  [
    combo("rift", 11, 6, 39, 164, 164, 10, 6, 76, 0, 0, true),
    combo("prism", 8, 5, 37, 266, 47, 16, 15, 15),
  ],
  [
    combo("rake", 5, 6, 26, 118, 71, 13, 9, 69, -2),
    combo("fang", 5, 8, 30, 96, 72, 16, 14, 26, 10, 4),
  ],
  [
    combo("aegis", 10, 7, 43, 122, 98, 13, 12, 39),
    combo("verdict", 12, 5, 46, 156, 135, 21, 18, 79),
  ],
  [
    combo("fizz", 8, 10, 34, 133, 144, 11, 10, 83),
    combo("cork", 6, 5, 29, 227, 49, 15, 14, 13),
  ],
  [
    combo("reap", 13, 7, 44, 149, 149, 15, 11, 51, 0, 0, true),
    combo("glacier", 11, 9, 44, 194, 88, 20, 17, 55),
  ],
  [
    combo("roots", 10, 7, 39, 156, 58, 12, 5, 87),
    combo("thunder", 9, 6, 39, 166, 108, 17, 15, 45),
  ],
  [
    combo("gale", 7, 8, 33, 151, 151, 10, 12, 77, 0, 4, true),
    combo("talon", 6, 10, 32, 105, 79, 14, 14, 33, 7, 6),
  ],
] as const;
// K projectile and L melee finisher, in roster order with owl last.
export const finishKits = [
  [
    combo("needle", 5, 1, 25, 0, 0, 9, 7, 12),
    combo("ambush", 9, 6, 36, 99, 54, 15, 13, 22, 6),
  ],
  [
    combo("cask", 12, 1, 43, 0, 0, 15, 11, 26),
    combo("cleaver", 20, 6, 56, 143, 75, 25, 19, 34),
  ],
  [
    combo("comet", 9, 1, 35, 0, 0, 13, 10, 16),
    combo("collapse", 16, 6, 47, 146, 80, 20, 17, 58),
  ],
  [
    combo("snare", 6, 1, 28, 0, 0, 8, 5, 11),
    combo("maul", 8, 8, 36, 92, 60, 18, 15, 31, 9, 3),
  ],
  [
    combo("disc", 10, 1, 39, 0, 0, 12, 10, 19),
    combo("bastion", 14, 7, 45, 117, 84, 20, 17, 26, 3),
  ],
  [
    combo("spritz", 8, 1, 35, 0, 0, 6, 5, 14),
    combo("shaker", 12, 5, 40, 130, 65, 21, 17, 72),
  ],
  [
    combo("leech", 10, 1, 38, 0, 0, 11, 8, 16),
    combo("execute", 18, 5, 53, 138, 67, 22, 17, 23),
  ],
  [
    combo("wisp", 9, 1, 36, 0, 0, 10, 8, 18),
    combo("stampede", 16, 7, 46, 132, 72, 19, 16, 42),
  ],
  [
    combo("plume", 7, 1, 33, 0, 0, 9, 8, 23),
    combo("typhoon", 11, 8, 42, 124, 83, 17, 16, 68, 4, 5),
  ],
] as const;
const combos = new Map(
  [...comboPairs, ...finishKits].flat().map((move) => [move.id, move]),
);
const routes = new Map(
  finishKits.flatMap(
    ([k, l]) =>
      [
        [k.id, "shot"],
        [l.id, "smash"],
      ] as const,
  ),
);
export function finishRoute(id: string) {
  return routes.get(id);
}
// Pitch is relative to facing, positive above the horizontal. Lock it on startup.
export function finishContact(
  f: Fighter,
  dx: number,
  dy: number,
  move: ReturnType<typeof combo>,
) {
  if (move.radial) return Math.hypot(dx, dy) < move.reach;
  const cos = Math.cos(f.finishPitch),
    sin = Math.sin(f.finishPitch);
  const along = dx * f.dir * cos + dy * sin,
    across = dy * cos - dx * f.dir * sin;
  return along >= -8 && along < move.reach && Math.abs(across) < move.height;
}
export function comboMove(move: string) {
  return combos.get(move);
}
function launchAngle(f: Fighter, grab: boolean, source: string) {
  const combo = comboMove(f.move);
  if (combo && source === "strike") return combo.angle;
  if (f.hero === 0 && f.move === "hit" && f.lightIndex < 2)
    return f.lightIndex === 0 ? 10 : 68;
  if (grab) return f.prev.has("up") ? 78 : 29;
  if (source !== "strike") return source === "spell" ? 23 : 40;
  return (
    arc(f)?.angle ??
    (
      {
        heavy: [24, 44, 66, 33, 69, 34, 41, 57, 6][f.owl ? 8 : f.hero],
        dash: 21,
        rise: 79,
        pounce: 53,
        dive: -58,
        golf: 22,
        beer: 48,
        special: 40,
        nova: 55,
        eclipse: 57,
        hit: [25, 42, 62, 38, 51, 29, 44, 49][f.hero],
      } as Record<string, number>
    )[f.move] ??
    33
  );
}
export type EventFn = (f: Fighter, label: string) => void;
export const items = [
  "Läkedryck",
  "Bärsärk",
  "Gudasköld",
  "Vingstövlar",
  "Kraftkristall",
  "Jätteöl",
  "Spökmantel",
  "Kruttunna",
  "Frostklot",
  "Guldkrona",
];
export type Seat = {
  hero: number;
  cpu: boolean;
  level: number;
  ready: boolean;
  connected: boolean;
};
export function defaultOpponent(hero: number) {
  return hero === 6 ? 4 : hero ^ 1;
}
export class Game {
  seats: Seat[] = [];
  setup(seats: Seat[]) {
    this.seats = seats;
    this.fighters = seats.map(({ hero }, i) => {
      const f = fighter(hero, i % 2 ? 1 : -1, this.lives);
      if (seats.length === 3) {
        f.team = i;
        if (i === 2) f.x = 0;
      } else f.x += Math.sign(f.x) * Math.floor(i / 2) * 126;
      return f;
    });
  }
  get over() {
    const survivor = this.fighters.find((f) => f.lives > 0);
    return (
      !survivor ||
      !this.fighters.some((f) => f.lives > 0 && f.team !== survivor.team)
    );
  }
  enemies(f: Fighter) {
    const distance = (o: Fighter) => Math.hypot(o.x - f.x, o.y - f.y);
    return this.fighters
      .filter((o) => o.team !== f.team && o.lives > 0 && !o.respawn)
      .sort((a, b) => distance(a) - distance(b));
  }

  fighters: Fighter[];
  tick = 0;
  startCountdown() {
    this.tick = -5 * 60;
  }
  get announcement() {
    if (this.practice || this.over) return "";
    return this.tick < 0
      ? String(Math.ceil(-this.tick / 60))
      : this.tick < 42
        ? "GO!"
        : "";
  }
  practice = false;
  drop: number[] = [];
  shots: {
    x: number;
    y: number;
    d: number;
    kind?: string;
    style?: number;
    victims?: number;
    vy?: number;
    life?: number;
    f: Fighter;
  }[] = [];
  stage: StageId = "arena";
  get platforms() {
    return this.stage === "ship"
      ? shipFloors(Math.max(0, this.tick))
      : this.stage === "farm"
        ? farmFloors(Math.max(0, this.tick))
        : floors;
  }
  lives: number;
  emit: EventFn;
  sound: EventFn = () => {};
  difficulty: number;
  constructor(
    hero: number | boolean = false,
    lives = 3,
    emit: EventFn = () => {},
    difficulty = 1,
  ) {
    this.lives = lives;
    this.emit = emit;
    this.difficulty = difficulty;
    this.fighters = [
      fighter(hero, -1, lives),
      fighter(defaultOpponent(+hero), 1, lives),
    ];
  }
  bot(index = 1) {
    const f = this.fighters[index],
      difficulty = this.seats[index]?.level ?? this.difficulty;
    const o = this.enemies(f)[0];
    if (!o || !f.lives) return new Set<string>();
    let k = new Set<string>(),
      dx = o.x - f.x,
      dy = o.y - f.y,
      t = this.tick + Math.floor(index / 2) * 11;
    let press = (a: string) => k.add(a);
    let returnHome = Math.abs(f.x) > 535 || f.y < 0;
    let goal = returnHome ? -f.x : dx;
    if (Math.abs(goal) > 56 || returnHome) press(goal > 0 ? "right" : "left");
    if (returnHome && f.vy < 0) {
      if (f.air) press("jump");
      else {
        press("up");
        press("special");
      }
    } else if (dy > 65 && t % 25 === 1) press("jump");
    else if (dy < -60 && f.ground > 0) {
      press("down");
      if (t % 14 === 0) press("jump");
    } else if (Math.abs(dx) < 112 && Math.abs(dy) < 80) {
      if (f.meter >= 100 && f.charge < 34) press("ult");
      else if (o.blocking) press("grab");
      else if (t % (28 - difficulty * 6) === 0) press(t % 3 ? "hit" : "heavy");
      if (difficulty > 1 && o.wind > 0 && t % 10 < difficulty * 2)
        press("shield");
    } else if (Math.abs(dx) > 148 && t % 87 === 1) press("special");
    if (
      !returnHome &&
      !f.cd &&
      Math.abs(dx) > 180 &&
      Math.abs(dy) < 56 &&
      t % 62 === 0 &&
      (f.hero === 2 || f.owl)
    ) {
      k.clear();
      press("special");
    }
    if (f.hero === 7 && !f.cd && !returnHome && !f.stun && f.meter < 100) {
      if (!f.totem && f.ground >= 0 && t % 90 === 0) {
        k.clear();
        press("down");
        press("special");
      } else if (
        t % 43 === 0 &&
        (Math.abs(dx) < 200 || (f.totem && Math.abs(o.x - f.totemX) < 130))
      ) {
        k.clear();
        press("special");
      }
    }
    if (f.hero === 3 && !f.morph && !returnHome && t % 240 === 60) {
      press("down");
      press("special");
    }
    if (f.hopWindow) press("jump");
    if (
      difficulty >= 2 &&
      !returnHome &&
      f.confirm &&
      f.move === "upper" &&
      f.ground >= 0
    ) {
      k.clear();
      press("up");
      press("jump");
      press("hit");
    } else if (difficulty >= 2 && f.ground >= 0 && k.has("hit") && t % 4 === 0)
      press("up");
    if (f.barrel) press("use");
    return k;
  }
  // Cancel pending attacks, including charged swings, on the contact frame.
  stagger(f: Fighter, frames: number) {
    f.lightWindow = 0;
    f.active = f.struck = f.confirm = 0;
    f.queuedLight = false;
    f.command = "";
    f.buffer = f.hopWindow = f.jumpBuffer = 0;
    f.fast = false;
    f.cd = 0;
    f.stunLength = f.stun = Math.max(f.stun, frames);
    f.wind = f.anim = f.charge = f.parry = f.flip = f.roll = f.hang = 0;
    f.blocking = false;
    f.action = f.move = "";
    f.launch = 0;
  }
  private deal(attacker: Fighter, target: Fighter, amount: number) {
    target.damage += amount;
    if (amount <= 0) return;
    const stats = attacker.stats;
    stats.dealt += amount;
    stats.hits++;
    stats.biggest = Math.max(stats.biggest, amount);
  }
  hit(
    f: Fighter,
    o: Fighter,
    dmg: number,
    power: number,
    grab = false,
    light?: Strike,
    source: "strike" | "spell" | "barrel" = "strike",
    projectileAngle?: number,
    spellId?: string,
  ) {
    if (!o.lives || o.respawn || f.team === o.team || o.inv || o.impact) return;
    if (source === "strike") f.struck |= 1 << this.fighters.indexOf(o);
    if (o.reflect && o.hero === 4 && !grab && source === "strike") {
      this.stagger(f, 29);
      this.deal(o, f, dmg);
      f.vx = -f.dir * 9;
      f.vy = 6;
      this.emit(o, "Reflekterat!");
      o.reflect = 0;
      return;
    }
    if (o.blocking && !grab && o.blocks > 0) {
      const perfect = o.parry > 0;
      if (perfect) o.stats.parries++;
      if (--o.blocks === 0) {
        o.shieldCooldown = 300;
        o.blocking = false;
        o.parry = 0;
      }
      this.stagger(
        f,
        perfect
          ? 40
          : source !== "strike"
            ? 8
            : f.move === "heavy"
              ? 32
              : light
                ? 14
                : 23,
      );
      f.vx = (Math.sign(f.x - o.x) || -f.dir) * 1.3;
      o.cd = 0;
      this.emit(
        o,
        !o.blocks ? "Sköldpaus! 5 s" : perfect ? "Parering!" : "Block!",
      );
      return;
    }
    if (f.hero === 0 && (f.x - o.x) * o.dir < 0) dmg *= 1.2;
    if (f.hero === 3 && f.y > o.y + 12 && f.vy < 0) dmg *= 1.3;
    if (f.hero === 2 && !grab && source !== "barrel" && ++f.spells % 3 === 0) {
      dmg *= 1.5;
      this.emit(f, "Resonans!");
    }
    if (f.hero === 0 && (light || spellId === "needle")) {
      const target = this.fighters.indexOf(o);
      f.marks = f.mark === target && f.markTime ? Math.min(3, f.marks + 1) : 1;
      f.mark = target;
      f.markTime = 180;
      if (f.marks === 3) this.emit(o, "Märkt!");
    }
    if (f.big && f.chargedStrike && source === "strike") {
      dmg *= 1.35;
      power *= 1.25;
    }
    if (o.armor && !grab && power < 13) {
      this.deal(f, o, dmg * 0.65);
      this.emit(o, "Pansar!");
      return;
    }
    if (f.hero === 6 && source === "strike" && f.action === "heavy")
      f.damage = Math.max(0, f.damage - 6);
    if (source === "strike") {
      if (
        f.move === "ambush" &&
        f.mark === this.fighters.indexOf(o) &&
        f.markTime
      ) {
        dmg += f.marks * 3;
        power += f.marks * 2;
        f.marks = f.markTime = 0;
        this.emit(o, "Bakhåll!");
      }
      if (f.move === "execute" && o.damage >= 100) {
        dmg += 7;
        power += 6;
        this.emit(o, "Domedag!");
      }
      if (f.move === "bastion") {
        f.blocks = Math.min(3, f.blocks + 1);
        f.shieldCooldown = 0;
      }
      if (f.move === "stampede") {
        f.totem = 360;
        f.totemX = o.x;
        f.totemY = o.y;
      }
      if (f.move === "typhoon") {
        f.air = 1;
        f.rose = f.leapt = false;
        f.vy = 9;
        f.ground = -1;
      }
      if (f.move === "maul") {
        f.vx = -5 * f.dir;
        f.vy = 6;
        f.ground = -1;
      }
      if (f.move === "shaker") {
        f.vx = -7 * f.dir;
        f.vy = 4;
        f.ground = -1;
      }
    }
    if (spellId === "leech") f.damage = Math.max(0, f.damage - 6);
    dmg *= f.boost ? 1.5 : 1;
    // Use pre-hit damage so openers stay unchanged. Cap the extra window at 100 ms.
    const extraStun = Math.min(6, Math.floor(o.damage / 25));
    this.deal(f, o, dmg);
    o.meter = Math.min(100, o.meter + dmg * 0.3);
    f.meter = Math.min(100, f.meter + dmg * 0.5);
    let v =
      power *
      (1 + o.damage / 89) *
      (heroStats[f.hero].force / heroStats[o.hero].resistance) *
      (o.big ? 1 - Math.min(0.14, o.damage * 0.001) : 1) *
      (f.giant ? 1.28 : 1);
    const steering = Number(o.prev.has("up")) - Number(o.prev.has("down"));
    const aimed = f.aimed && source === "strike" && comboMove(f.move);
    const angle =
      (projectileAngle ??
        (aimed && f.finishPitch
          ? f.finishPitch
          : (launchAngle(f, grab, source) * Math.PI) / 180)) +
      (steering * 11 * Math.PI) / 180;
    const speed = v * 1.19;
    o.vx =
      (projectileAngle !== undefined
        ? 1
        : grab || aimed
          ? f.dir
          : Math.sign(o.x - f.x) || f.dir) *
      speed *
      Math.cos(angle);
    o.vy = speed * Math.sin(angle);
    if (source === "strike" && !grab) f.confirm = 9;
    // Keep launch distance independent of the longer counterattack lockout.
    const linker = light && light.power < 3;
    const launch = linker ? 5 : Math.min(45, Math.round(v + 5));
    o.chain = o.stun ? o.chain + 1 : 1;
    const minimum = power >= 14 ? 32 : f.big ? 26 : 20;
    const baseStun = linker
      ? minimum
      : Math.max(launch, minimum - 8 * (o.chain - 1));
    this.stagger(o, baseStun + extraStun);
    o.launch = launch;
    if (spellId === "snare") {
      o.vx = Math.max(-12, Math.min(12, (f.x - o.x) * 0.13));
      o.vy = 4;
      o.stun = o.stunLength = Math.max(28, o.stun);
    }
    if (source === "strike") {
      if (f.move === "rift") {
        o.vx = (f.x - o.x) * 0.075;
        o.vy = 5;
      }
      if (f.move === "roots") {
        o.vx = 0;
        o.vy = 1;
        o.stun = o.stunLength = Math.max(o.stun, 29);
      }
      if (f.move === "reap") f.damage = Math.max(0, f.damage - 5);
    }
    if (source === "strike" && f.move === "heavy" && !light) {
      f.impact = o.impact = f.big ? 6 : 4;
    }
    if (comboMove(f.move) && source === "strike")
      f.impact = o.impact = comboMove(f.move)!.power >= 15 ? 6 : 3;
    o.ground = -1;
    this.emit(o, "+" + Math.round(dmg) + "%");
    this.sound(f, power >= 12 ? "smash" : "hit");
  }
  detonate(
    f: Fighter,
    x: number,
    y: number,
    r: number,
    dmg: number,
    power: number,
  ) {
    f.hasRune = false;
    this.sound(f, "smash");
    for (const o of this.enemies(f))
      if (Math.hypot(o.x - x, o.y + 30 - y) < r)
        this.hit(f, o, dmg, power, false, undefined, "spell");
  }
  step(keys: Keys, second?: Keys) {
    this.advance([keys, second]);
  }
  private frozenKeys: Keys[] = [];
  advance(inputs: (Keys | undefined)[]) {
    if (this.over) return;
    if (this.tick < 0) {
      this.tick++;
      return;
    }
    const previousFloors = this.platforms;
    this.tick++;
    const floors = this.platforms;
    if (this.stage !== "arena") {
      // Move supported actors before input so jumps and drop-through start at the new platform position.
      for (const f of this.fighters) {
        const index = f.hang ? f.hang - 1 : f.ground;
        if (index < 0 || f.respawn) continue;
        f.x += floors[index][0] - previousFloors[index][0];
        f.y += floors[index][2] - previousFloors[index][2];
      }
      const support = this.drop[3];
      if (support !== undefined) {
        this.drop[0] = floors[support][0];
        this.drop[1] = floors[support][2] + 32;
      }
    }
    for (const f of this.fighters)
      if (f.shieldCooldown && !--f.shieldCooldown) f.blocks = 3;
    const remember = () =>
      inputs.forEach((keys, i) => {
        if (keys)
          for (const key of keys) (this.frozenKeys[i] ??= new Set()).add(key);
      });
    const paused = this.fighters.map((f, i) => {
      if (f.respawn) {
        f.respawn--;
        return true;
      }
      if (!f.impact) return false;
      f.impact--;
      for (const key of inputs[i] ?? [])
        (this.frozenKeys[i] ??= new Set()).add(key);
      return true;
    });
    // The last six frames of a nova suspend the arena before detonation.
    const stopping = this.fighters.filter(
      (f) => f.move === "nova" && f.wind > 1 && f.wind <= 7,
    );
    if (stopping.length) {
      remember();
      for (const caster of stopping) {
        caster.anim--;
        caster.wind--;
      }
      return;
    }
    if (!this.practice && this.tick % 480 === 0) {
      const visible = floors
        .slice(1)
        .filter(([x, , y]) =>
          this.fighters.some(
            (f) => Math.abs(f.y - y) < 275 && Math.abs(f.x - x) < 380,
          ),
        );
      const pool = visible.length ? visible : floors.slice(1);
      const support = pool[Math.floor(Math.random() * pool.length)];
      const [x, , y] = support;
      this.drop = [
        x,
        y + 32,
        Math.random() < 0.025 && this.lives > 1
          ? 9
          : Math.floor(Math.random() * 9),
        ...(this.stage !== "arena" ? [floors.indexOf(support)] : []),
      ];
    }
    this.fighters.forEach((f, i) => {
      if (!f.lives || paused[i]) return;
      const k = new Set(inputs[i] ?? this.bot(i));
      for (const key of this.frozenKeys[i] ?? []) k.add(key);
      this.frozenKeys[i]?.clear();
      let held = (s: string) => k.has(s),
        tap = (s: string) => held(s) && !f.prev.has(s);
      let dx = Number(held("right")) - Number(held("left"));
      if (f.lightWindow) f.lightWindow--;

      // Preserve the direction at button-down, even if the stick returns to neutral.
      if (f.buffer > 0 && !--f.buffer) f.command = "";
      const lightPress =
        tap("hit") || held("hitPress") || (f.stun === 1 && held("hit"));
      // Resolve the chord in either order before the first attack connects.
      const [chord, finisher] = comboPairs[f.owl ? 8 : f.hero];
      const [shotFinish, smashFinish] = finishKits[f.owl ? 8 : f.hero];
      const canCombo = !f.stun && !f.charge && !held("shield");
      const dy = +held("up") - +held("down");
      const directed = dx !== 0 || dy !== 0;
      const route =
        canCombo && directed && f.lightWindow > 0 && f.lightIndex === 1;
      const chordPressed =
        canCombo &&
        (!chord.lift || !f.leapt) &&
        !(route && !lightPress) &&
        ((tap("special") && (lightPress || (f.move === "hit" && f.wind > 0))) ||
          (lightPress && f.move === "special" && f.wind > 0));
      const lateThird = f.lightIndex === 2 && f.move === "hit" && f.wind > 0;
      const pendingThird =
        f.command === "hit" && f.buffer > 0 && !f.aim && !f.vertical;
      const directionTap = ["right", "left", "up", "down"].some(tap);
      const finishPressed =
        (route && (lightPress || (pendingThird && directionTap))) ||
        (canCombo && directed && lateThird && directionTap);
      const alternate = route && (tap("special") || tap("heavy"));
      if (
        ((chordPressed && (f.move === "hit" || f.move === "special")) ||
          (finishPressed && f.lightIndex === 2)) &&
        f.wind
      ) {
        f.wind = f.cd = f.anim = 0;
      }
      const command = chordPressed
        ? chord.id
        : finishPressed
          ? finisher.id
          : alternate
            ? tap("heavy")
              ? smashFinish.id
              : shotFinish.id
            : ["dodge", "grab", "special", "heavy", "ult", "use"].find((key) =>
                tap(key),
              ) || (lightPress ? "hit" : "");
      const shielding = held("shield") && f.blocks > 0;
      if (command && !f.charge && (!shielding || command === "dodge")) {
        f.command = command;
        f.aim = dx;
        f.vertical = dy;
        f.buffer = 6;
        if (
          (comboMove(command) && command !== chord.id) ||
          (command === "hit" && f.lightWindow && !dx && !f.vertical)
        )
          f.buffer = Math.max(6, f.cd + 1);
      }
      if (f.hopWindow) {
        f.hopWindow--;
        if (!held("jump") && !held("wHeld") && f.vy > 0) {
          f.vy = Math.min(f.vy, heroStats[f.hero].jump * 0.54);
          f.hopWindow = 0;
        }
      }
      if (
        f.ground < 0 &&
        f.vy <= 0 &&
        !f.stun &&
        !f.roll &&
        tap("down") &&
        !held("special") &&
        !lightPress &&
        !held("jump")
      )
        f.fast = true;

      for (let a of [
        "gravity",
        "confirm",
        "markTime",
        "armor",
        "reflect",
        "tech",
        "techLock",
        "shiftFx",
        "carry",
        "runeTime",
        "cd",
        "inv",
        "stun",
        "anim",
        "parry",
        "boost",
        "giant",
        "landing",
        "morph",
        "totem",
        "ghost",
        "wings",
        "roll",
      ] as const)
        if (f[a] > 0) f[a]--;
      if (!f.runeTime) f.hasRune = false;
      if (!f.markTime) f.marks = 0;
      if (f.stun && f.blocks && tap("shield") && !f.techLock) {
        f.tech = 8;
        f.techLock = 36;
      }
      f.meter = Math.min(100, f.meter + 1 / 120);
      let free =
        !(
          (f.action === "heavy" || f.action === "car" || comboMove(f.action)) &&
          f.anim
        ) &&
        !f.stun &&
        !f.wind &&
        !f.roll;
      f.blocking = free && shielding && !f.charge;
      if (f.blocking || f.roll) {
        f.active = f.confirm = 0;
        f.lightWindow = 0;
        f.queuedLight = false;
      }
      if (f.blocking && tap("shield")) f.parry = 5;
      // Allow three frames for a keyboard direction to become an attack chord.
      if (held("wPress")) f.jumpDelay = 4;
      if (tap("descend") && f.ground > 0) f.dropDelay = 4;
      const aiming =
        command ||
        comboMove(f.command) ||
        held("special") ||
        held("hit") ||
        held("heavy") ||
        shielding;
      if (aiming) f.jumpDelay = f.dropDelay = 0;
      const jumpNow = f.jumpDelay > 0 && --f.jumpDelay === 0;
      const dropNow =
        f.dropDelay > 0 ? --f.dropDelay === 0 : held("descend") && !aiming;
      const offstage = Math.abs(f.x) > floors[0][1] / 2 || f.y < 0;
      if (jumpNow || tap("jump") || held("jumpPress"))
        f.jumpBuffer = offstage ? 15 : 8;
      else if (f.jumpBuffer) f.jumpBuffer--;
      if (f.flip) f.flip--;
      if (f.hang && (!held("grab") || f.jumpBuffer)) {
        f.hang = 0;
        f.vy = f.jumpBuffer ? 14 : -2;
        f.jumpBuffer = 0;
      }
      if (free && !f.stun && !f.hang) {
        if (dx && !f.charge && !f.active && !(f.action === "car" && f.anim))
          f.dir = dx;
        const launcher = f.move === "upper" || f.move === "juggle";
        const chain = f.move === "hit" && f.lightWindow > 0;
        const shift =
          f.hero === 3 &&
          ["dive", "pounce", "upper", "juggle", "forward", "spike"].includes(
            f.move,
          );
        const jumpCancel =
          f.confirm &&
          f.jumpBuffer &&
          (launcher || chain || f.move === "sweep") &&
          (f.ground >= 0 || f.air || f.wings);
        const specialCancel =
          f.command === "special" &&
          ((chain && f.hero !== 1) ||
            (launcher && f.hero === 1) ||
            (shift && f.vertical < 0));
        const branch =
          chain &&
          (comboMove(f.command) ||
            (f.command === "hit" && (f.vertical || f.aim)));
        if (
          f.confirm &&
          !shielding &&
          (jumpCancel ||
            specialCancel ||
            branch ||
            (shift && f.command === "hit"))
        ) {
          if (shift && specialCancel && f.vertical < 0) f.morph = 0;
          f.cd = f.active = f.confirm = f.anim = f.lightWindow = 0;
          if (jumpCancel) f.action = f.move = "";
        }
        if (f.command === "dodge" && (f.ground >= 0 || !f.used) && !f.cd) {
          f.command = "";
          f.hopWindow = 0;
          f.used = f.ground < 0;
          f.fast = false;
          f.roll = 12;
          this.sound(f, "roll");
          f.inv = Math.max(12, f.inv);
          f.cd = 28;
          const norm = Math.hypot(f.aim, f.vertical) || 1;
          f.vx = f.used ? (11 * f.aim) / norm : f.aim * 11;
          f.vy = f.used ? (11 * f.vertical) / norm : 0;
        } else if (!f.blocking) {
          if (f.jumpBuffer || (dropNow && f.ground > 0 && !f.cd)) {
            f.jumpBuffer = 0;
            f.hopWindow = 0;
            f.fast = false;
            if (f.ground >= 0) f.airFacing = f.dir;
            if ((dropNow || held("down")) && f.ground > 0) {
              f.y -= 5;
              f.vy = -2;
              f.ground = -1;
            } else if (f.ground >= 0 || f.air || f.wings) {
              if (f.ground < 0) {
                f.airFacing ||= f.dir;
                f.air = 0;
                f.flip = 22;
                this.emit(f, "Dubbelhopp");
                f.vy = heroStats[f.hero].jump + (offstage ? 6 : 2);
                if (offstage && f.move === "dash") {
                  f.anim = 0;
                  f.move = "";
                }
              } else {
                f.vy = heroStats[f.hero].jump;
                f.hopWindow = 7;
                this.sound(f, "jump");
              }
              f.ground = -1;
            }
          }
          if (!f.cd) {
            const cmd = f.command;
            if (cmd && cmd !== "dodge") f.command = "";
            const up = cmd ? f.vertical > 0 : held("up"),
              down = cmd ? f.vertical < 0 : held("down"),
              side = cmd ? f.aim : dx;
            const aerial = f.ground < 0;
            if (side && cmd) f.dir = side;
            if (cmd === "hit" && aerial && f.airFacing) f.dir = f.airFacing;
            let move = "";
            if (f.charge) {
              if (!held("ult") || f.charge >= 80) move = "golf";
              else f.charge++;
            } else if (
              (cmd === "ult" || (!cmd && held("ult"))) &&
              f.meter >= 100
            ) {
              if (f.hero >= 4)
                move = ["car", "festival", "grave", "storm"][f.hero - 4];
              else if (f.hero === 2) move = "nova";
              else if (f.hero === 3) move = "eclipse";
              else if (f.big) move = "beer";
              else {
                f.charge = 1;
                this.sound(f, "charge");
              }
            } else if (cmd === "use" && f.barrel) {
              this.shots.push({ x: f.x, y: f.y + 30, d: f.dir, f });
              f.barrel = false;
              this.sound(f, "throw");
            } else if (cmd === "grab") move = "grab";
            else if (cmd === "special")
              move = up ? "rise" : down ? "down" : side ? "dash" : "special";
            else if (comboMove(cmd)) move = cmd;
            else if (cmd === "heavy") move = "heavy";
            else if (cmd === "hit")
              move = aerial
                ? up
                  ? "juggle"
                  : down
                    ? "spike"
                    : side
                      ? side === f.dir
                        ? "forward"
                        : "back"
                      : "air"
                : up
                  ? "upper"
                  : down
                    ? "sweep"
                    : side
                      ? "side"
                      : "hit";
            if (move) {
              if (move === "dash" && f.hero === 3)
                move = f.leapt ? "" : f.owl ? "dive" : "pounce";
              if (move === "down" && f.hero === 3 && f.morph) move = "";
              if (move === "rise" && f.rose && f.ground < 0) move = "";
              if (move) {
                let ult = [
                  "beer",
                  "golf",
                  "nova",
                  "eclipse",
                  "car",
                  "festival",
                  "grave",
                  "storm",
                ].includes(move);
                if (ult) f.meter = 0;
                f.struck = f.active = f.age = f.confirm = 0;
                f.chargedStrike = f.big && move === "heavy" && f.rage >= 3;
                if (f.chargedStrike) f.rage = 0;
                f.move = f.action = move;
                f.aimed =
                  move === finisher.id ||
                  move === shotFinish.id ||
                  move === smashFinish.id;
                f.finishPitch = f.aimed
                  ? Math.atan2(f.vertical, Math.abs(side))
                  : 0;
                f.wind =
                  move === "nova" || move === "eclipse"
                    ? 16
                    : move === "beer"
                      ? 28
                      : move === "heavy"
                        ? heavyMove(f).wind
                        : move === "golf"
                          ? 2
                          : f.big
                            ? 7
                            : 3;
                f.cd =
                  f.wind +
                  (ult
                    ? 35
                    : move === "down"
                      ? f.hero === 3
                        ? 12
                        : 60
                      : move === "hit" && !f.big
                        ? 10
                        : 21);
                f.anim = f.wind + 10;
                if (move === "storm") {
                  f.wind = 23;
                  f.anim = 48;
                  f.cd = 65;
                  this.emit(f, "Åskstorm!");
                }
                if (f.hero === 7 && move === "special") {
                  f.wind = 9;
                  f.anim = 24;
                  f.cd = 38;
                }
                const comboSpec = comboMove(move);
                if (comboSpec) {
                  if (move === "cleaver")
                    f.armor = Math.max(f.armor, comboSpec.wind + 4);
                  if (move === "aegis") f.reflect = 12;
                  f.wind = comboSpec.wind;
                  f.cd = f.anim = comboSpec.duration;
                  f.vx = f.flip = f.hopWindow = f.jumpBuffer = 0;
                  f.fast = false;
                }
                if (move === "car") {
                  f.wind = 9;
                  f.anim = 42;
                  f.vx = 0;
                  f.cd = 60;
                  f.inv = Math.max(f.inv, 40);
                  this.emit(f, "Full gas!");
                }
                if (move === "festival" || move === "grave") {
                  f.wind = 18;
                  f.anim = 38;
                  f.cd = 58;
                  this.emit(f, move === "grave" ? "AH" : "Sista rundan!");
                }
                const directional = arc(f);
                if (directional) {
                  f.flip = 0;
                  f.wind = directional.wind;
                  f.cd = f.anim =
                    f.wind + directional.frames + directional.rest - 1;
                }
                if (move === "heavy") {
                  f.anim = f.cd = f.wind + heavyMove(f).recovery - 1;
                  f.vx = 0;
                  f.flip = 0;
                }
                if (move === "pounce" || move === "dive") {
                  f.leapt = true;
                  f.fast = false;
                  f.hopWindow = 0;
                  f.flip = 0;
                  f.wind = f.owl ? 17 : 22;
                  f.anim = f.wind + 10;
                  f.cd = f.anim + 12;
                  f.vy = f.owl ? (f.ground >= 0 ? 9 : 2) : 6.6;
                  f.vx = f.dir * (f.owl ? 9 : 8);
                  f.ground = -1;
                  this.sound(f, "jump");
                }
                f.queuedLight = false;
                if (move === "hit") {
                  const moves = lightMoves(f.hero, f.owl);
                  f.lightIndex = f.lightWindow ? f.lightIndex + 1 : 0;
                  const strike = moves[f.lightIndex];
                  f.wind = strike.wind;
                  f.cd = f.anim = strike.duration;
                  f.lightWindow =
                    f.lightIndex < moves.length - 1 ? strike.duration + 21 : 0;
                  // Step into the next stroke without crossing the target.
                  const gap = ((this.enemies(f)[0]?.x ?? f.x) - f.x) * f.dir;
                  if (f.lightIndex && gap > 48 && gap < 145)
                    f.vx = f.dir * Math.min(9, (gap - 48) / 3);
                } else f.lightWindow = 0;
                if (move === "nova") this.emit(f, "Brb vänta");
                if (move === "eclipse") this.emit(f, "Månförmörkelse!");
                if (move === "beer") this.emit(f, "100%!!");
                if (move === "rise") {
                  f.rose = true;
                  f.fast = false;
                  f.hopWindow = 0;
                  f.vy = offstage ? 20 : 16;
                  f.ground = -1;
                }
                if (move === "dash") {
                  const marked = this.fighters[f.mark];
                  if (
                    f.hero === 0 &&
                    f.marks === 3 &&
                    marked?.lives &&
                    !marked.respawn &&
                    Math.abs(f.x - marked.x) < 400
                  ) {
                    f.x = marked.x - marked.dir * 42;
                    f.y = marked.y;
                    f.dir = marked.dir;
                    f.vx = 0;
                    f.marks = f.markTime = 0;
                    this.emit(f, "Skuggsteg!");
                  } else if (f.hero === 2) {
                    const orb = this.shots.find(
                      (s) =>
                        s.f === f &&
                        s.kind === "bolt" &&
                        (s.x - f.x) * f.dir > 0 &&
                        Math.abs(s.x - f.x) < 550,
                    );
                    if (orb) {
                      f.x = orb.x;
                      f.y = orb.y - 42;
                      this.shots.splice(this.shots.indexOf(orb), 1);
                    } else f.x += f.dir * 145;
                    f.inv = Math.max(f.inv, 10);
                    f.vx = 0;
                  } else if (f.hero === 7) {
                    if (f.totem) {
                      f.x = f.totemX;
                      f.y = f.totemY;
                      f.totem = 0;
                      f.vx = f.vy = 0;
                      f.fast = false;
                      f.inv = Math.max(9, f.inv);
                      this.emit(f, "Andesteg!");
                    } else {
                      f.vx = 0;
                      f.wind = 7;
                      f.anim = 19;
                    }
                  } else f.vx = f.dir * [16, 11, 0, 0, 10, 19, 13][f.hero];
                }
                if (move === "down" && f.hero === 3) {
                  f.owl = !f.owl;
                  f.shiftFx = f.carry = 12;
                  f.flip = 0;
                  f.cd = 6;
                  f.morph = 90;
                  this.emit(f, f.owl ? "Uggla" : "Panter");
                  this.sound(f, "shift");
                } else if (move === "down" && f.hero === 2) {
                  f.inv = Math.max(f.inv, 32);
                  f.reflect = 32;
                  this.emit(f, "Arkan spegel");
                  this.sound(f, "shift");
                } else if (move === "down") {
                  if (f.hero === 7) {
                    f.totem = 360;
                    f.totemX = f.x;
                    f.totemY = f.y;
                    this.sound(f, "shift");
                    this.emit(f, "Åsktotem!");
                  } else if (f.hero === 4) {
                    f.reflect = 35;
                    this.emit(f, "Reflective damage");
                  } else if (f.hero === 5) {
                    f.damage = Math.max(0, f.damage - 12);
                    this.emit(f, "−12 %");
                  } else if (f.hero === 6) {
                    f.armor = 55;
                    this.emit(f, "Benpansar");
                  } else if (f.big) {
                    f.damage = Math.max(0, f.damage - 9);
                    f.rage = Math.min(3, f.rage + 1);
                    f.armor = 90;
                  } else f.inv = Math.max(f.inv, 23);
                  if (f.hero < 2) this.emit(f, f.big ? "−9%" : "Dimma!");
                }
              }
            }
          }
        }
        const returning = offstage && dx * f.x < 0;

        if (
          !f.roll &&
          !f.carry &&
          !(f.anim && comboMove(f.move)) &&
          !(f.move === "car" && f.anim) &&
          (f.move !== "dash" || !f.anim) &&
          !(f.wind && ["pounce", "dive", "heavy"].includes(f.move))
        )
          f.vx +=
            (dx *
              (heroStats[f.hero].run + (returning ? 3 : 0)) *
              (f.blocking || f.charge ? 0.23 : 1) -
              f.vx) *
            0.58;
      }
      f.prev = new Set(k);
    });
    // Read both players' defenses before resolving strikes, even on the last windup frame.
    this.fighters.forEach((f, i) => {
      if (!f.lives || paused[i]) return;
      const targets = this.enemies(f),
        o = targets[0];
      if (
        !f.stun &&
        f.wind ===
          Math.min(
            f.big ? 7 : 4,
            f.action === "hit"
              ? lightMoves(f.hero, f.owl)[f.lightIndex].wind
              : f.big
                ? 7
                : 3,
          ) &&
        !["down", "beer", "golf"].includes(f.move)
      )
        this.sound(f, "swing");
      if (!f.stun && f.move === "dive" && f.wind === 10) f.vy = -15;
      if (
        !f.stun &&
        f.move === "dive" &&
        f.wind > 1 &&
        ((f.ground >= 0 && f.wind < 10) ||
          (f.vy < 0 &&
            Math.abs(f.x - o.x) < 66 &&
            f.y - o.y < 56 &&
            f.y >= o.y))
      )
        f.wind = 1;
      const comboSpec = comboMove(f.move);
      if (comboSpec && !f.stun && f.anim) {
        if (f.wind === 3) {
          f.vx = f.dir * comboSpec.travel * Math.cos(f.finishPitch);
          if (f.finishPitch && comboSpec.travel) {
            f.vy =
              Math.abs(comboSpec.travel) * Math.sin(f.finishPitch) +
              (f.finishPitch > 0 ? 2 : 0);
            if (f.finishPitch < 0 && f.ground > 0) f.y -= 5;
            f.ground = -1;
            f.leapt = true;
          } else if (comboSpec.lift) {
            f.vy = comboSpec.lift;
            f.ground = -1;
            f.leapt = true;
          }
        } else if (!f.wind && !f.active) f.vx *= 0.78;
      }
      const first = !f.stun && f.wind > 0 && !--f.wind;
      if (first) {
        f.active =
          comboSpec?.active ??
          arc(f)?.frames ??
          (f.move === "heavy"
            ? 5
            : ["hit", "dash", "rise", "special", "pounce", "dive"].includes(
                  f.move,
                )
              ? 3
              : 1);
        if (
          f.hero === 7 &&
          ["storm", "dash", "special", "rise"].includes(f.move)
        ) {
          this.sound(f, f.move === "storm" ? "slam" : "shift");
          if (f.move === "storm" || f.move === "special") f.active = 1;
        }
        if (f.move === "car") {
          f.active = 32;
          f.vx = f.dir * 17;
          this.sound(f, "slam");
        }
        if (f.move === "festival" || f.move === "grave") this.sound(f, "slam");
        f.age = 0;
      }
      if (!f.stun && f.active) {
        f.active--;
        if (!first) f.age++;

        if (first && f.move === "heavy" && f.hero === 2) this.sound(f, "smash");
        if (f.move === "beer") this.sound(f, "slam");
        if (f.move === "golf") this.sound(f, "golf");
        let m = f.move,
          beer = m === "beer",
          golf = m === "golf",
          heavy = m === "heavy",
          grab = m === "grab";
        const light =
          m === "hit" ? lightMoves(f.hero, f.owl)[f.lightIndex] : undefined;
        if (first && finishRoute(m) === "shot") {
          const fire = (x: number, y: number, offset = 0) => {
            const a = f.finishPitch + offset;
            this.shots.push({
              x,
              y: y + 38,
              d: f.dir * Math.cos(a),
              vy: 15 * Math.sin(a),
              kind: "volley",
              life: 36,
              f,
              style: f.owl ? 8 : f.hero,
            });
          };
          fire(f.x, f.y);
          if (m === "spritz") {
            fire(f.x, f.y, 0.29);
            fire(f.x, f.y, -0.29);
          }
          if (m === "wisp" && f.totem) fire(f.totemX, f.totemY);
          return;
        }
        if (first && m === "collapse" && f.hasRune) {
          this.detonate(f, f.runeX, f.runeY, 138, 12, 9);
        }
        if (first && m === "sweep" && f.hero === 2) {
          f.hasRune = true;
          f.runeTime = 300;
          f.runeX = f.x + f.dir * 98;
          f.runeY = f.y;
        }
        if (first && m === "upper" && f.hero === 2 && f.hasRune) {
          f.gravity = 60;
          f.hasRune = false;
          this.emit(f, "Gravitationsfält");
        }
        if (first && m === "heavy" && f.hero === 2) {
          for (const orb of this.shots.filter(
            (s) => s.f === f && s.kind === "bolt" && Math.abs(s.x - f.x) < 220,
          )) {
            orb.kind = "shard";
            for (const vy of [-6, 6]) this.shots.push({ ...orb, vy });
          }
        }
        if (first && m === "nova") {
          if (f.hasRune) this.detonate(f, f.runeX, f.runeY, 180, 17, 14);
          this.shots = this.shots.filter((s) => {
            if (s.f !== f || !s.kind) return true;
            this.detonate(f, s.x, s.y, 130, 14, 12);
            return false;
          });
        }
        if (first && m === "special" && (f.hero === 0 || f.hero === 5)) {
          f.active = 0;
          for (const vy of f.hero === 0 ? [-2, 0, 2] : [0])
            this.shots.push({
              x: f.x,
              y: f.y + 40,
              d: f.dir,
              f,
              kind: f.hero === 0 ? "knife" : "bottle",
              vy,
              life: 42,
            });
          return;
        }
        if (m === "special" && (f.hero === 2 || f.owl)) {
          f.active = 0;
          this.shots.push({
            x: f.x,
            y: f.y + 42,
            d: f.dir,
            f,
            kind: f.owl ? "feather" : "bolt",
          });
          this.sound(f, "shift");
          return;
        }
        if (first && (m === "nova" || m === "eclipse" || (heavy && f.big)))
          this.sound(f, "slam");
        for (const o of targets) {
          if (f.stun) break;
          if (f.struck & (1 << this.fighters.indexOf(o))) continue;
          const directional = arc(f);
          if (directional) {
            if (contact(f, o, directional))
              this.hit(f, o, directional.damage, directional.power);
            continue;
          }
          const dist = o.x - f.x;
          if (f.hero === 7 && (m === "special" || m === "storm")) {
            const storm = m === "storm";
            const near = Math.hypot(dist, o.y - f.y) < (storm ? 285 : 205);
            const echo =
              f.totem &&
              Math.hypot(o.x - f.totemX, o.y - f.totemY) < (storm ? 285 : 145);
            if (near || echo)
              this.hit(
                f,
                o,
                storm ? 36 : 12,
                storm ? 24 : 9,
                false,
                undefined,
                "spell",
              );
            continue;
          }
          if (f.hero === 7 && m === "dash") {
            if (
              dist * f.dir >= -20 &&
              Math.abs(dist) < 245 &&
              Math.abs(o.y - f.y) < 62
            )
              this.hit(f, o, 9, 13);
            continue;
          }
          if (["car", "festival", "grave"].includes(m)) {
            if (
              m === "car" &&
              Math.abs(dist) < 125 &&
              Math.abs(o.y - f.y) < 105
            )
              this.hit(f, o, 36, 26);
            if (
              m === "festival" &&
              Math.abs(dist) < 360 &&
              Math.abs(o.y - f.y) < 210
            )
              this.hit(f, o, 32, 21);
            if (m === "grave" && Math.hypot(dist, o.y - f.y) < 290) {
              this.hit(f, o, 39, 25);
              f.damage = Math.max(0, f.damage - 10);
            }
            continue;
          }
          if (m === "special" && f.hero === 6) {
            if (
              dist * f.dir >= 0 &&
              Math.abs(dist) < 300 &&
              Math.abs(o.y - f.y) < 80
            ) {
              this.hit(f, o, 8, 4);
              if (o.stun) {
                o.vx = -f.dir * 12;
                o.vy = 3;
              }
            }
            continue;
          }
          if (m === "special" && f.hero === 3) {
            if (Math.hypot(dist, o.y - f.y) < 180) this.hit(f, o, 9, 12);
            continue;
          }
          if (m === "nova" || m === "eclipse") {
            const nova = m === "nova";
            if (Math.hypot(dist, o.y - f.y) < (nova ? 315 : 230))
              this.hit(f, o, nova ? 32 : 40, nova ? 22 : 27);
            continue;
          }
          if (heavy) {
            const h = heavyMove(f);

            if (
              dist * f.dir >= -20 &&
              Math.abs(dist) < h.reach &&
              Math.abs(o.y - f.y) < h.height
            ) {
              const edge = f.big && Math.abs(dist) > h.reach * 0.72;
              this.hit(f, o, h.damage, h.power * (edge ? 1.14 : 1));
            }
            continue;
          }
          if (m === "special" && f.big) {
            if (Math.hypot(dist, o.y - f.y) < 165) this.hit(f, o, 14, 10);
            continue;
          }
          if (comboSpec) {
            const touches = finishContact(f, dist, o.y - f.y, comboSpec);
            const echo =
              m === "thunder" &&
              f.totem &&
              Math.hypot(o.x - f.totemX, o.y - f.totemY) < 108;
            if (touches || echo)
              this.hit(f, o, comboSpec.damage, comboSpec.power);
            continue;
          }
          if (m === "pounce" || m === "dive") {
            if (Math.abs(dist) < 78 && Math.abs(o.y - f.y) < 80)
              this.hit(f, o, f.owl ? 14 : 16, f.owl ? 13 : 11);
            continue;
          }
          let reach = light
            ? light.reach
            : beer
              ? 385
              : golf
                ? 152
                : grab
                  ? 82
                  : m === "special"
                    ? 158
                    : f.big
                      ? 125
                      : 103;
          if (
            m !== "down" &&
            Math.abs(dist) < reach &&
            (dist * f.dir >= -30 || beer || m === "rise" || m === "special") &&
            Math.abs(o.y - f.y) < (beer ? 52 : m === "upper" ? 145 : 86)
          ) {
            this.hit(
              f,
              o,
              light
                ? light.damage
                : beer
                  ? 38
                  : golf
                    ? 24 + f.charge * 0.22
                    : grab
                      ? 9
                      : f.big
                        ? 14
                        : 8,
              light
                ? light.power
                : beer
                  ? 26
                  : golf
                    ? 13 + f.charge * 0.24
                    : grab
                      ? 11
                      : f.big
                        ? 10
                        : 7,
              grab,
              light,
            );
            if (grab) break;
          }
        }
        f.charge = 0;
      }
    });
    this.fighters.forEach((f, i) => {
      if (!f.lives || paused[i]) return;
      const o = this.enemies(f)[0],
        held = (s: string) => f.prev.has(s);
      if (!f.hang) {
        for (const caster of this.enemies(f))
          if (
            caster.gravity &&
            Math.hypot(f.x - caster.runeX, f.y - caster.runeY) < 180
          ) {
            f.vx += (caster.runeX - f.x) * 0.036;
            f.vy += 0.72;
          }
        f.x += f.vx;
        if (f.stun) f.vx *= f.launch ? 0.976 : 0.73;
        if (f.launch) f.launch--;
        let old = f.y;
        f.vy = f.fast
          ? -20
          : Math.max(
              f.owl &&
                !(f.move === "dive" && f.anim) &&
                !f.stun &&
                (held("jump") || held("wHeld"))
                ? -2.4
                : -17,
              f.vy - 0.55,
            );
        f.y += f.vy;
        if (!f.airFacing) f.airFacing = f.dir;
        const riding = f.ground;
        f.ground = -1;
        floors.forEach(([x, w, y], j) => {
          let edge = Math.abs(f.x - x) - w / 2;
          if (
            edge <= 0 &&
            old >= (riding === j ? y : previousFloors[j][2]) &&
            f.y <= y &&
            f.vy <= 0
          ) {
            if (f.tech && f.stun && f.vy < -3) {
              f.stun = f.launch = f.tech = 0;
              f.inv = 18;
              f.vx *= 0.2;
              this.emit(f, "Teknik!");
            }
            if (f.vy < -7) f.landing = 9;
            f.airFacing = 0;
            f.leapt = false;
            f.fast = false;
            f.hopWindow = 0;
            f.y = y;
            f.vy = 0;
            f.ground = j;
            f.rose = false;
            f.air = 1;
            f.flip = 0;
            f.used = false;
          } else if (
            !f.stun &&
            held("grab") &&
            !held("down") &&
            edge > 0 &&
            edge < 26 &&
            f.y < y &&
            f.y > y - 65 &&
            f.vy < 0
          ) {
            f.hang = j + 1;
            f.rose = false;
            f.y = y - 49;
            f.vy = f.vx = 0;
            f.air = 1;
          }
        });
      }
      let [x, y, a] = this.drop;
      if (
        Math.hypot(f.x - x, f.y + 32 - y) < 52 &&
        !(a === 9 && f.lives === this.lives) &&
        !(a === 7 && f.barrel)
      ) {
        this.drop = [];
        f.stats.pickups++;
        this.emit(f, items[a]);
        switch (a) {
          case 0:
            f.damage = Math.max(0, f.damage - 30);
            break;
          case 1:
            f.boost = 600;
            break;
          case 2:
            f.inv = 300;
            break;
          case 3:
            f.wings = 480;
            break;
          case 4:
            f.meter = Math.min(100, f.meter + 40);
            break;
          case 5:
            f.giant = 600;
            break;
          case 6:
            f.ghost = 480;
            break;
          case 7:
            f.barrel = true;
            break;
          case 8:
            if (o) this.stagger(o, 120);
            break;
          case 9:
            f.lives++;
        }
      }
      if (
        Math.abs(f.x) > bounds.side ||
        f.y < bounds.bottom ||
        f.y > bounds.top
      ) {
        this.emit(f, "Utslagen!");
        this.frozenKeys[i]?.clear();
        Object.assign(f, fighter(f.hero, i % 2 ? 1 : -1, f.lives - 1), {
          blocks: f.blocks,
          shieldCooldown: f.shieldCooldown,
          team: f.team,
          ...(this.fighters.length === 3 && i === 2 ? { x: 0 } : {}),
          stats: f.stats,
          meter: f.meter,
          inv: 104,
          respawn: f.lives > 1 ? 3 * 60 : 0,
        });
      }
    });
    this.shots = this.shots.filter((s) => {
      if (s.life !== undefined && --s.life <= 0) return false;
      const shot =
        s.kind === "volley" ? finishKits[s.style ?? 0][0] : undefined;
      if (shot?.id === "disc" && s.life === 18) {
        s.d *= -1;
        s.vy = -(s.vy ?? 0);
        s.victims = 0;
      }
      if (shot?.id === "plume" && (s.life ?? 36) < 33) {
        const target = this.enemies(s.f).find(
          (o) => (o.x - s.x) * s.d + ((o.y + 38 - s.y) * (s.vy ?? 0)) / 15 > 0,
        );
        if (target) {
          const a = Math.atan2(s.vy ?? 0, s.d * 15);
          const delta = Math.atan2(target.y + 38 - s.y, target.x - s.x) - a;
          const turn = a + 0.092 * Math.sin(delta);
          s.d = Math.cos(turn);
          s.vy = 15 * Math.sin(turn);
        }
      }
      s.y += s.vy ?? 0;
      s.x +=
        s.d *
        (s.kind === "bolt"
          ? s.f.prev.has("special")
            ? 3
            : 12
          : s.kind
            ? 15
            : 11);
      if (
        s.kind === "bolt" &&
        s.f.hasRune &&
        Math.hypot(s.f.runeX - s.x, s.f.runeY + 42 - s.y) < 40
      ) {
        this.detonate(s.f, s.x, s.y, 150, 20, 16);
        return false;
      }
      const o = this.enemies(s.f).find(
        (o) =>
          !((s.victims ?? 0) & (1 << this.fighters.indexOf(o))) &&
          Math.hypot(o.x - s.x, o.y + 32 - s.y) < 55,
      );
      if (o) {
        if (o.reflect) {
          s.f = o;
          s.victims = 0;
          s.d *= -1;
          if (s.kind === "volley") {
            s.vy = -(s.vy ?? 0);
            s.y += s.vy * 4;
          }
          s.x += s.d * 55;
          this.emit(o, "Speglad!");
          return true;
        }
        if (shot) {
          const angle = Math.atan2(s.vy ?? 0, s.d * 15);
          const lift = (shot.angle * Math.PI) / 180;
          this.hit(
            s.f,
            o,
            shot.damage,
            shot.power,
            false,
            undefined,
            "spell",
            Math.abs(s.vy ?? 0) < 0.01
              ? s.d > 0
                ? lift
                : Math.PI - lift
              : angle,
            shot.id,
          );
          if (shot.id === "cask") {
            this.emit(o, "Skål!");
            for (const other of this.enemies(s.f))
              if (other !== o && Math.hypot(other.x - o.x, other.y - o.y) < 135)
                this.hit(s.f, other, 9, 8, false, undefined, "spell");
          }
          if (shot.id === "disc" || shot.id === "comet") {
            s.victims = (s.victims ?? 0) | (1 << this.fighters.indexOf(o));
            return true;
          }
          return false;
        }
        if (s.kind === "bottle") {
          this.detonate(s.f, s.x, s.y, 95, 13, 9);
          return false;
        }
        this.hit(
          s.f,
          o,
          s.kind === "knife" ? 4 : s.kind === "bolt" ? 12 : s.kind ? 7 : 22,
          s.kind === "knife" ? 3 : s.kind === "bolt" ? 9 : s.kind ? 6 : 17,
          false,
          undefined,
          s.kind ? "spell" : "barrel",
        );
        return false;
      }
      return Math.abs(s.x) < bounds.side;
    });
  }
}
