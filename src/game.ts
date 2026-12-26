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
export function fighter(big: boolean, side: number, lives: number) {
  return {
    big,
    x: side * 195,
    y: 0,
    dir: -side,
    vx: 0,
    vy: 0,
    ground: 0,
    air: 1,
    jumpBuffer: 0,
    flip: 0,
    damage: 0,
    lives,
    meter: 0,
    stun: 0,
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
  shots: { x: number; y: number; d: number; f: Fighter }[] = [];
  lives: number;
  emit: EventFn;
  difficulty: number;
  constructor(
    big = false,
    lives = 3,
    emit: EventFn = () => {},
    difficulty = 1,
  ) {
    this.lives = lives;
    this.emit = emit;
    this.difficulty = difficulty;
    this.fighters = [fighter(big, -1, lives), fighter(!big, 1, lives)];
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
    if (f.barrel) press("use");
    return k;
  }
  hit(f: Fighter, o: Fighter, dmg: number, power: number, grab = false) {
    if (o.inv) return;
    if (o.blocking && !grab && o.guard > 0) {
      if (o.parry) {
        f.stun = 32;
        f.wind = 0;
        this.emit(o, "Parering!");
        return;
      }
      o.guard -= dmg * 2;
      if (o.guard <= 0) {
        o.stun = 95;
        o.blocking = false;
        this.emit(o, "Sköldbrott!");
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
    o.stun = Math.min(45, Math.round(v + 5));
    o.ground = -1;
    o.hang = 0;
    o.wind = o.charge = 0;
    o.blocking = false;
    this.emit(o, "+" + Math.round(dmg) + "%");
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
      let o = this.fighters[1 - i],
        k = i ? second : keys;
      let held = (s: string) => k.has(s),
        tap = (s: string) => held(s) && !f.prev.has(s);
      let dx = Number(held("right")) - Number(held("left"));
      for (let a of [
        "cd",
        "inv",
        "stun",
        "anim",
        "parry",
        "boost",
        "giant",
        "ghost",
        "wings",
        "roll",
      ] as const)
        if (f[a] > 0) f[a]--;
      f.meter = Math.min(100, f.meter + 1 / 120);
      let free = !f.stun && !f.wind && !f.roll;
      f.blocking = free && held("shield") && f.guard > 0 && !f.charge;
      if (f.blocking && tap("shield")) f.parry = 5;
      f.guard = Math.max(
        0,
        Math.min(100, f.guard + (f.blocking ? -0.36 : 0.24)),
      );
      if (f.blocking && f.guard === 0) {
        f.stun = 95;
        f.blocking = false;
        this.emit(f, "Sköldbrott!");
      }
      if (tap("jump") || held("jumpPress")) f.jumpBuffer = 8;
      else if (f.jumpBuffer) f.jumpBuffer--;
      if (f.flip) f.flip--;
      if (f.hang && (!held("grab") || f.jumpBuffer)) {
        f.hang = 0;
        f.vy = f.jumpBuffer ? 14 : -2;
        f.jumpBuffer = 0;
      }
      if (free && !f.hang) {
        if (dx && !f.charge) f.dir = dx;
        if (tap("dodge") && (f.ground >= 0 || !f.used) && !f.cd) {
          f.used = f.ground < 0;
          f.roll = 12;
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
                f.vy = 15;
              } else f.vy = 13;
              f.ground = -1;
            }
          }
          if (!f.cd) {
            let move = "";
            if (f.charge) {
              if (!held("ult") || f.charge >= 80) move = "golf";
              else f.charge++;
            } else if (held("ult") && f.meter >= 100) {
              if (f.big) move = "beer";
              else f.charge = 1;
            } else if (held("use") && f.barrel) {
              this.shots.push({ x: f.x, y: f.y + 30, d: f.dir, f });
              f.barrel = false;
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
            else if (held("hit")) move = held("up") ? "upper" : "hit";
            if (move) {
              if (move === "rise" && f.action === "rise" && f.ground < 0)
                move = "";
              if (move) {
                let ult = move === "beer" || move === "golf";
                if (ult) f.meter = 0;
                f.move = f.action = move;
                f.wind =
                  move === "beer"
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
                      ? 60
                      : move === "hit" && !f.big
                        ? 10
                        : 21);
                f.anim = f.wind + 10;
                if (move === "beer") this.emit(f, "100%!!");
                if (move === "rise") {
                  f.vy = 16;
                  f.ground = -1;
                }
                if (move === "dash") f.vx = f.dir * (f.big ? 11 : 16);
                if (move === "down") {
                  if (f.big) f.damage = Math.max(0, f.damage - 9);
                  else f.inv = Math.max(f.inv, 23);
                  this.emit(f, f.big ? "−9%" : "Dimma!");
                }
              }
            }
          }
        }
        if ((!f.roll && f.move !== "dash") || (!f.roll && !f.anim))
          f.vx +=
            (dx * (f.big ? 4.6 : 6.7) * (f.blocking || f.charge ? 0.23 : 1) -
              f.vx) *
            0.58;
      }
      if (f.wind && !--f.wind) {
        let m = f.move,
          dist = o.x - f.x,
          beer = m === "beer",
          golf = m === "golf",
          heavy = m === "heavy",
          grab = m === "grab";
        let reach = beer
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
            beer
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
            beer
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
          );
        }
        f.charge = 0;
      }
      if (!f.hang) {
        f.x += f.vx;
        if (f.stun) f.vx *= 0.976;
        let old = f.y;
        f.vy = Math.max(-17, f.vy - 0.55);
        f.y += f.vy;
        f.ground = -1;
        floors.forEach(([x, w, y], j) => {
          let edge = Math.abs(f.x - x) - w / 2;
          if (edge <= 0 && old >= y && f.y <= y && f.vy <= 0) {
            f.y = y;
            f.vy = 0;
            f.ground = j;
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
            o.stun = 120;
            break;
          case 9:
            f.lives++;
        }
      }
      if (Math.abs(f.x) > 815 || f.y < -195 || f.y > 915) {
        this.emit(f, "Utslagen!");
        Object.assign(f, fighter(f.big, i ? 1 : -1, f.lives - 1), {
          meter: f.meter,
          inv: 104,
        });
      }
      f.prev = new Set(k);
    });
    this.shots = this.shots.filter((s) => {
      s.x += s.d * 11;
      let o = this.fighters.find((f) => f !== s.f)!;
      if (Math.hypot(o.x - s.x, o.y + 32 - s.y) < 55) {
        this.hit(s.f, o, 22, 17);
        return false;
      }
      return Math.abs(s.x) < 820;
    });
  }
}
