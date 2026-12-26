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
export function lightMoves(hero: boolean | number) {
  return [dagger, axe, staff, claws][+hero];
}
type Strike = (typeof dagger)[number];
export function fighter(hero: number | boolean, side: number, lives: number) {
  return {
    hero: +hero,
    big: +hero === 1,
    owl: false,
    morph: 0,
    x: side * 195,
    y: 0,
    dir: -side,
    vx: 0,
    vy: 0,
    ground: 0,
    air: 1,
    rose: false,
    jumpBuffer: 0,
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
export class Game {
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
  bot() {
    let [o, f] = this.fighters,
      k = new Set<string>(),
      dx = o.x - f.x,
      dy = o.y - f.y,
      t = this.tick;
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
      else if (t % (28 - this.difficulty * 6) === 0)
        press(t % 3 ? "hit" : "heavy");
      if (this.difficulty > 1 && o.wind > 0 && t % 10 < this.difficulty * 2)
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
    if (f.barrel) press("use");
    return k;
  }
  // Cancel pending attacks, including charged swings, on the contact frame.
  stagger(f: Fighter, frames: number) {
    f.lightWindow = 0;
    f.queuedLight = false;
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
  ) {
    if (o.inv) return;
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
    dmg *= f.boost ? 1.5 : 1;
    o.damage += dmg;
    o.meter = Math.min(100, o.meter + dmg * 0.3);
    f.meter = Math.min(100, f.meter + dmg * 0.5);
    let v =
      power * (1 + o.damage / 89) * (o.big ? 0.88 : 1) * (f.giant ? 1.28 : 1);
    o.vx = (grab ? f.dir : Math.sign(o.x - f.x) || f.dir) * v;
    o.vy = v * (grab && f.prev.has("up") ? 1.55 : 0.64);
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
    o.ground = -1;
    this.emit(o, "+" + Math.round(dmg) + "%");
    this.sound(f, power >= 12 ? "smash" : "hit");
  }
  step(keys: Keys, second = this.bot()) {
    if (this.fighters.some((f) => !f.lives)) return;
    this.tick++;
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
      const k = i ? second : keys;
      let held = (s: string) => k.has(s),
        tap = (s: string) => held(s) && !f.prev.has(s);
      let dx = Number(held("right")) - Number(held("left"));
      if (f.lightWindow) f.lightWindow--;
      // One follow-up may be buffered. Holding through stagger can start a
      // counter on recovery, but cannot repeat the whole chain.
      const lightPress =
        tap("hit") || held("hitPress") || (f.stun === 1 && held("hit"));
      if (
        f.stun <= 1 &&
        !held("shield") &&
        !f.charge &&
        !held("up") &&
        lightPress &&
        (f.cd <= 1 || f.lightWindow)
      )
        f.queuedLight = true;
      for (let a of [
        "cd",
        "inv",
        "stun",
        "anim",
        "parry",
        "boost",
        "giant",
        "morph",
        "ghost",
        "wings",
        "roll",
      ] as const)
        if (f[a] > 0) f[a]--;
      f.meter = Math.min(100, f.meter + 1 / 120);
      let free = !f.stun && !f.wind && !f.roll;
      f.blocking = free && held("shield") && f.guard > 0 && !f.charge;
      if (f.blocking || f.roll) {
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
        if (dx && !f.charge) f.dir = dx;
        if (tap("dodge") && (f.ground >= 0 || !f.used) && !f.cd) {
          f.used = f.ground < 0;
          f.roll = 12;
          this.sound(f, "roll");
          f.inv = Math.max(12, f.inv);
          f.cd = 28;
          f.vx = f.dir * 11;
          f.vy = 0;
        } else if (!f.blocking) {
          if (f.jumpBuffer) {
            f.jumpBuffer = 0;
            if (held("down") && f.ground > 0) {
              f.y -= 5;
              f.vy = -2;
              f.ground = -1;
            } else if (f.ground >= 0 || f.air || f.wings) {
              if (f.ground < 0) {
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
                this.sound(f, "jump");
              }
              f.ground = -1;
            }
          }
          if (!f.cd) {
            let move = "";
            if (f.charge) {
              if (!held("ult") || f.charge >= 80) move = "golf";
              else f.charge++;
            } else if (held("ult") && f.meter >= 100) {
              if (f.hero === 2) move = "nova";
              else if (f.hero === 3) move = "eclipse";
              else if (f.big) move = "beer";
              else {
                f.charge = 1;
                this.sound(f, "charge");
              }
            } else if (held("use") && f.barrel) {
              this.shots.push({ x: f.x, y: f.y + 30, d: f.dir, f });
              f.barrel = false;
              this.sound(f, "throw");
            } else if (tap("grab")) move = "grab";
            else if (held("special"))
              move = held("up")
                ? "rise"
                : held("down")
                  ? "down"
                  : dx
                    ? "dash"
                    : "special";
            else if (held("heavy")) move = "heavy";
            else if (held("up") && (tap("hit") || held("hitPress")))
              move = "upper";
            else if (f.queuedLight) move = "hit";
            if (move) {
              if (move === "down" && f.hero === 3 && f.morph) move = "";
              if (move === "rise" && f.rose && f.ground < 0) move = "";
              if (move) {
                let ult = ["beer", "golf", "nova", "eclipse"].includes(move);
                if (ult) f.meter = 0;
                f.move = f.action = move;
                f.wind =
                  move === "nova" || move === "eclipse"
                    ? 16
                    : move === "beer"
                      ? 28
                      : move === "heavy"
                        ? 14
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
                f.queuedLight = false;
                if (move === "hit") {
                  const moves = lightMoves(f.hero);
                  f.lightIndex = f.lightWindow ? f.lightIndex + 1 : 0;
                  const strike = moves[f.lightIndex];
                  f.wind = strike.wind;
                  f.cd = f.anim = strike.duration;
                  f.lightWindow =
                    f.lightIndex < moves.length - 1 ? strike.duration + 21 : 0;
                  // Step into the next stroke without crossing the target.
                  const gap = (this.fighters[1 - i].x - f.x) * f.dir;
                  if (f.lightIndex && gap > 48 && gap < 145)
                    f.vx = f.dir * Math.min(9, (gap - 48) / 3);
                } else f.lightWindow = 0;
                if (move === "nova") this.emit(f, "Brb vänta");
                if (move === "eclipse") this.emit(f, "Månförmörkelse!");
                if (move === "beer") this.emit(f, "100%!!");
                if (move === "rise") {
                  f.rose = true;
                  f.vy = offstage ? 20 : 16;
                  f.ground = -1;
                }
                if (move === "dash") {
                  if (f.hero === 2) {
                    f.x += f.dir * 145;
                    f.inv = Math.max(f.inv, 10);
                    f.vx = 0;
                  } else
                    f.vx =
                      f.dir *
                      (f.hero === 3 ? (f.owl ? 21 : 18) : f.big ? 11 : 16);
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
        if (!f.roll && (f.move !== "dash" || !f.anim))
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
      const o = this.fighters[1 - i];
      if (
        !f.stun &&
        f.wind ===
          Math.min(
            f.big ? 7 : 4,
            f.action === "hit"
              ? lightMoves(f.hero)[f.lightIndex].wind
              : f.big
                ? 7
                : 3,
          ) &&
        !["down", "beer", "golf"].includes(f.move)
      )
        this.sound(f, "swing");
      if (!f.stun && f.wind && !--f.wind) {
        if (f.move === "beer") this.sound(f, "slam");
        if (f.move === "golf") this.sound(f, "golf");
        let m = f.move,
          dist = o.x - f.x,
          beer = m === "beer",
          golf = m === "golf",
          heavy = m === "heavy",
          grab = m === "grab";
        const light =
          m === "hit" ? lightMoves(f.hero)[f.lightIndex] : undefined;
        if (m === "special" && (f.hero === 2 || f.owl)) {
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
        if (m === "nova" || m === "eclipse") {
          const nova = m === "nova";
          this.sound(f, "slam");
          if (Math.hypot(dist, o.y - f.y) < (nova ? 315 : 230))
            this.hit(f, o, nova ? 32 : 40, nova ? 22 : 27);
          return;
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
                  : heavy
                    ? 21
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
                  : heavy
                    ? 14
                    : grab
                      ? 11
                      : f.big
                        ? 10
                        : 7,
            grab,
            light,
          );
        }
        f.charge = 0;
      }
    });
    this.fighters.forEach((f, i) => {
      const o = this.fighters[1 - i],
        held = (s: string) => f.prev.has(s);
      if (!f.hang) {
        f.x += f.vx;
        if (f.stun) f.vx *= f.launch ? 0.976 : 0.73;
        if (f.launch) f.launch--;
        let old = f.y;
        f.vy = Math.max(
          f.owl && !f.stun && held("jump") ? -2.4 : -17,
          f.vy - 0.55,
        );
        f.y += f.vy;
        f.ground = -1;
        floors.forEach(([x, w, y], j) => {
          let edge = Math.abs(f.x - x) - w / 2;
          if (edge <= 0 && old >= y && f.y <= y && f.vy <= 0) {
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
            this.stagger(o, 120);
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
        Object.assign(f, fighter(f.hero, i ? 1 : -1, f.lives - 1), {
          meter: f.meter,
          inv: 104,
        });
      }
    });
    this.shots = this.shots.filter((s) => {
      s.x += s.d * (s.kind ? 15 : 11);
      let o = this.fighters.find((f) => f !== s.f)!;
      if (Math.hypot(o.x - s.x, o.y + 32 - s.y) < 55) {
        this.hit(
          s.f,
          o,
          s.kind === "bolt" ? 12 : s.kind ? 7 : 22,
          s.kind === "bolt" ? 9 : s.kind ? 6 : 17,
        );
        return false;
      }
      return Math.abs(s.x) < bounds.side;
    });
  }
}
