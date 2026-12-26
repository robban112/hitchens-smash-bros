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
const heavies = [
  { wind: 16, recovery: 19, reach: 132, height: 88, damage: 20, power: 15 },
  { wind: 29, recovery: 33, reach: 173, height: 75, damage: 31, power: 22 },
  { wind: 24, recovery: 27, reach: 220, height: 158, damage: 25, power: 17 },
  { wind: 19, recovery: 23, reach: 105, height: 84, damage: 26, power: 17 },
  { wind: 18, recovery: 21, reach: 250, height: 94, damage: 11, power: 19 },
];
export function heavyMove(f: Fighter) {
  return heavies[f.owl ? 4 : f.hero];
}
export function lightMoves(hero: boolean | number, owl = false) {
  if (owl) return wings;
  return [dagger, axe, staff, claws][+hero];
}
type Strike = (typeof dagger)[number];
export function fighter(hero: number | boolean, side: number, lives: number) {
  return {
    hero: +hero,
    team: side < 0 ? 0 : 1,
    big: +hero === 1,
    owl: false,
    morph: 0,
    leapt: false,
    spells: 0,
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
    flip: 0,
    damage: 0,
    lives,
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
    guard: 100,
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
  const id = f.owl ? 4 : f.hero;
  return {
    wind: wind + [0, 4, 2, -1, 0][id],
    frames,
    rest: rest + [0, 5, 2, 0, 1][id],
    length: length + [0, 22, 27, -6, 9][id],
    from,
    to,
    damage: damage + [0, 4, 1, 1, -1][id],
    power: power * (f.big ? 1.12 : 1),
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
function launchAngle(f: Fighter, grab: boolean, source: string) {
  if (grab) return f.prev.has("up") ? 78 : 29;
  if (source !== "strike") return source === "spell" ? 23 : 40;
  return (
    arc(f)?.angle ??
    (
      {
        heavy: [24, 44, 66, 33, 6][f.owl ? 4 : f.hero],
        dash: 21,
        rise: 79,
        pounce: 53,
        dive: -58,
        golf: 22,
        beer: 48,
        special: 40,
        nova: 55,
        eclipse: 57,
        hit: [25, 42, 62, 38][f.hero],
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
export class Game {
  seats: Seat[] = [];
  setup(seats: Seat[]) {
    this.seats = seats;
    this.fighters = seats.map(({ hero }, i) => {
      const f = fighter(hero, i % 2 ? 1 : -1, this.lives);
      f.x += Math.sign(f.x) * Math.floor(i / 2) * 126;
      return f;
    });
  }
  get over() {
    return [0, 1].some(
      (team) => !this.fighters.some((f) => f.team === team && f.lives > 0),
    );
  }
  enemies(f: Fighter) {
    const distance = (o: Fighter) => Math.hypot(o.x - f.x, o.y - f.y);
    return this.fighters
      .filter((o) => o.team !== f.team && o.lives > 0)
      .sort((a, b) => distance(a) - distance(b));
  }

  fighters: Fighter[];
  tick = 0;
  drop: number[] = [];
  shots: { x: number; y: number; d: number; kind?: string; f: Fighter }[] = [];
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
    this.fighters = [fighter(hero, -1, lives), fighter(+hero ^ 1, 1, lives)];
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
  hit(
    f: Fighter,
    o: Fighter,
    dmg: number,
    power: number,
    grab = false,
    light?: Strike,
    source: "strike" | "spell" | "barrel" = "strike",
  ) {
    if (!o.lives || f.team === o.team || o.inv || o.impact) return;
    if (source === "strike") f.struck |= 1 << this.fighters.indexOf(o);
    if (o.blocking && !grab && o.guard > 0) {
      const perfect = o.parry > 0;
      if (!perfect) o.guard -= dmg * 2;
      if (o.guard <= 0) {
        this.stagger(o, 95);
        this.emit(o, "Sköldbrott!");
      } else {
        this.stagger(f, perfect ? 40 : 26);
        f.vx = (Math.sign(f.x - o.x) || -f.dir) * 1.3;
        o.cd = 0;
        this.emit(o, perfect ? "Parering!" : "Block!");
      }
      return;
    }
    if (f.hero === 0 && (f.x - o.x) * o.dir < 0) dmg *= 1.2;
    if (f.hero === 3 && f.y > o.y + 12 && f.vy < 0) dmg *= 1.3;
    if (f.hero === 2 && !grab && source !== "barrel" && ++f.spells % 3 === 0) {
      dmg *= 1.5;
      this.emit(f, "Resonans!");
    }
    dmg *= f.boost ? 1.5 : 1;
    o.damage += dmg;
    o.meter = Math.min(100, o.meter + dmg * 0.3);
    f.meter = Math.min(100, f.meter + dmg * 0.5);
    let v =
      power *
      (1 + o.damage / 89) *
      (o.big ? 0.88 - Math.min(0.14, o.damage * 0.001) : 1) *
      (f.giant ? 1.28 : 1);
    const angle = (launchAngle(f, grab, source) * Math.PI) / 180;
    const speed = v * 1.19;
    o.vx =
      (grab ? f.dir : Math.sign(o.x - f.x) || f.dir) * speed * Math.cos(angle);
    o.vy = speed * Math.sin(angle);
    if (source === "strike" && !grab) f.confirm = 9;
    // Keep launch distance independent of the longer counterattack lockout.
    const linker = light && light.power < 3;
    const launch = linker ? 5 : Math.min(45, Math.round(v + 5));
    o.chain = o.stun ? o.chain + 1 : 1;
    const minimum = power >= 14 ? 32 : f.big ? 26 : 20;
    this.stagger(
      o,
      linker ? minimum : Math.max(launch, minimum - 8 * (o.chain - 1)),
    );
    o.launch = launch;
    if (source === "strike" && f.move === "heavy" && !light) {
      f.impact = o.impact = f.big ? 6 : 4;
    }
    o.ground = -1;
    this.emit(o, "+" + Math.round(dmg) + "%");
    this.sound(f, power >= 12 ? "smash" : "hit");
  }
  step(keys: Keys, second?: Keys) {
    this.advance([keys, second]);
  }
  private frozenKeys: Keys[] = [];
  advance(inputs: (Keys | undefined)[]) {
    if (this.over) return;
    this.tick++;
    const remember = () =>
      inputs.forEach((keys, i) => {
        if (keys)
          for (const key of keys) (this.frozenKeys[i] ??= new Set()).add(key);
      });
    const paused = this.fighters.map((f, i) => {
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
    if (this.tick % 480 === 0) {
      const visible = floors
        .slice(1)
        .filter(([x, , y]) =>
          this.fighters.some(
            (f) => Math.abs(f.y - y) < 275 && Math.abs(f.x - x) < 380,
          ),
        );
      const pool = visible.length ? visible : floors.slice(1);
      let [x, , y] = pool[Math.floor(Math.random() * pool.length)];
      this.drop = [
        x,
        y + 32,
        Math.random() < 0.025 && this.lives > 1
          ? 9
          : Math.floor(Math.random() * 9),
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
      const command =
        ["dodge", "grab", "special", "heavy", "ult", "use"].find((key) =>
          tap(key),
        ) || (lightPress ? "hit" : "");
      if (command && !f.charge && (!held("shield") || command === "dodge")) {
        f.command = command;
        f.aim = dx;
        f.vertical = +held("up") - +held("down");
        f.buffer = 6;
        if (command === "hit" && f.lightWindow && !dx && !f.vertical)
          f.buffer = Math.max(6, f.cd + 1);
      }
      if (f.hopWindow) {
        f.hopWindow--;
        if (!held("jump") && f.vy > 0) {
          f.vy = Math.min(f.vy, 7);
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
        "confirm",
        "cd",
        "inv",
        "stun",
        "anim",
        "parry",
        "boost",
        "giant",
        "landing",
        "morph",
        "ghost",
        "wings",
        "roll",
      ] as const)
        if (f[a] > 0) f[a]--;
      f.meter = Math.min(100, f.meter + 1 / 120);
      let free =
        !(f.action === "heavy" && f.anim) && !f.stun && !f.wind && !f.roll;
      f.blocking = free && held("shield") && f.guard > 0 && !f.charge;
      if (f.blocking || f.roll) {
        f.active = f.confirm = 0;
        f.lightWindow = 0;
        f.queuedLight = false;
      }
      if (f.blocking && tap("shield")) f.parry = 5;
      f.guard = Math.max(
        0,
        Math.min(100, f.guard + (f.blocking ? -0.36 : 0.24)),
      );
      if (f.blocking && f.guard === 0) {
        this.stagger(f, 95);
        this.emit(f, "Sköldbrott!");
      }
      const offstage = Math.abs(f.x) > floors[0][1] / 2 || f.y < 0;
      if (tap("jump") || held("jumpPress")) f.jumpBuffer = offstage ? 15 : 8;
      else if (f.jumpBuffer) f.jumpBuffer--;
      if (f.flip) f.flip--;
      if (f.hang && (!held("grab") || f.jumpBuffer)) {
        f.hang = 0;
        f.vy = f.jumpBuffer ? 14 : -2;
        f.jumpBuffer = 0;
      }
      if (free && !f.stun && !f.hang) {
        if (dx && !f.charge && !f.active) f.dir = dx;
        const launcher = f.move === "upper" || f.move === "juggle";
        const chain = f.move === "hit" && f.lightWindow > 0;
        const shift = f.hero === 3 && ["dive", "pounce"].includes(f.move);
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
        const branch = chain && f.command === "hit" && (f.vertical || f.aim);
        if (
          f.confirm &&
          !held("shield") &&
          (jumpCancel ||
            specialCancel ||
            branch ||
            (shift && f.command === "hit"))
        ) {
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
          f.vx = f.used ? (11 * f.aim) / norm : f.dir * 11;
          f.vy = f.used ? (11 * f.vertical) / norm : 0;
        } else if (!f.blocking) {
          if (f.jumpBuffer) {
            f.jumpBuffer = 0;
            f.hopWindow = 0;
            f.fast = false;
            if (f.ground >= 0) f.airFacing = f.dir;
            if (held("down") && f.ground > 0) {
              f.y -= 5;
              f.vy = -2;
              f.ground = -1;
            } else if (f.ground >= 0 || f.air || f.wings) {
              if (f.ground < 0) {
                f.airFacing ||= f.dir;
                f.air = 0;
                f.flip = 22;
                this.emit(f, "Dubbelhopp");
                f.vy = offstage ? 19 : 15;
                if (offstage && f.move === "dash") {
                  f.anim = 0;
                  f.move = "";
                }
              } else {
                f.vy = 13;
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
              if (f.hero === 2) move = "nova";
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
                let ult = ["beer", "golf", "nova", "eclipse"].includes(move);
                if (ult) f.meter = 0;
                f.struck = f.active = f.age = f.confirm = 0;
                f.move = f.action = move;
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
                  const gap = (this.enemies(f)[0].x - f.x) * f.dir;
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
                  if (f.hero === 2) {
                    f.x += f.dir * 145;
                    f.inv = Math.max(f.inv, 10);
                    f.vx = 0;
                  } else f.vx = f.dir * (f.big ? 11 : 16);
                }
                if (move === "down" && f.hero === 3) {
                  f.owl = !f.owl;
                  f.morph = 90;
                  this.emit(f, f.owl ? "Uggla" : "Panter");
                  this.sound(f, "shift");
                } else if (move === "down" && f.hero === 2) {
                  f.inv = Math.max(f.inv, 32);
                  this.emit(f, "Arkan barriär");
                  this.sound(f, "shift");
                } else if (move === "down") {
                  if (f.big) f.damage = Math.max(0, f.damage - 9);
                  else f.inv = Math.max(f.inv, 23);
                  this.emit(f, f.big ? "−9%" : "Dimma!");
                }
              }
            }
          }
        }
        const returning = offstage && dx * f.x < 0;

        if (
          !f.roll &&
          (f.move !== "dash" || !f.anim) &&
          !(f.wind && ["pounce", "dive", "heavy"].includes(f.move))
        )
          f.vx +=
            (dx *
              (returning
                ? f.big
                  ? 8
                  : 9
                : f.hero === 3
                  ? 7.4
                  : f.hero === 2
                    ? 5.7
                    : f.big
                      ? 4.6
                      : 6.7) *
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
      const first = !f.stun && f.wind > 0 && !--f.wind;
      if (first) {
        f.active =
          arc(f)?.frames ??
          (f.move === "heavy"
            ? 5
            : ["hit", "dash", "rise", "special", "pounce", "dive"].includes(
                  f.move,
                )
              ? 3
              : 1);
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
        f.x += f.vx;
        if (f.stun) f.vx *= f.launch ? 0.976 : 0.73;
        if (f.launch) f.launch--;
        let old = f.y;
        f.vy = f.fast
          ? -20
          : Math.max(
              f.owl && !(f.move === "dive" && f.anim) && !f.stun && held("jump")
                ? -2.4
                : -17,
              f.vy - 0.55,
            );
        f.y += f.vy;
        if (!f.airFacing) f.airFacing = f.dir;
        f.ground = -1;
        floors.forEach(([x, w, y], j) => {
          let edge = Math.abs(f.x - x) - w / 2;
          if (edge <= 0 && old >= y && f.y <= y && f.vy <= 0) {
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
            f.hang = 1;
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
        Object.assign(f, fighter(f.hero, i % 2 ? 1 : -1, f.lives - 1), {
          meter: f.meter,
          inv: 104,
        });
      }
    });
    this.shots = this.shots.filter((s) => {
      s.x += s.d * (s.kind ? 15 : 11);
      const o = this.enemies(s.f).find(
        (o) => Math.hypot(o.x - s.x, o.y + 32 - s.y) < 55,
      );
      if (o) {
        this.hit(
          s.f,
          o,
          s.kind === "bolt" ? 12 : s.kind ? 7 : 22,
          s.kind === "bolt" ? 9 : s.kind ? 6 : 17,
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
