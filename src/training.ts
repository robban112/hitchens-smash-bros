import {
  Game,
  arc,
  arcAngle,
  lightMoves,
  heavyMove,
  comboMove,
  finishRoute,
  fighter,
  type Fighter,
} from "./game";
import { fx as c } from "./arena";
const bar = document.getElementById("training")!;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
let frames = 0,
  phase = 0,
  hits = 0,
  total = 0,
  gap = 0,
  escaped = false;
const speed = input("speed");
const meter = input("full");
const damage = input("percent");
export const training = {
  show(visible: boolean) {
    bar.hidden = !visible;
  },
  reset(g: Game) {
    g.fighters = g.fighters.map((f, i) => {
      const a = fighter(f.hero, i ? 1 : -1, g.lives);
      a.x = i ? 42 : -42;
      a.damage = i ? +damage.value : 0;
      a.meter = meter.checked ? 100 : 0;
      return a;
    });
    g.drop = [];
    g.shots = [];
    g.tick = hits = total = frames = phase = gap = 0;
    escaped = false;
  },
  bind(current: () => Game, clear: () => void) {
    input("resetLab").onclick = () => {
      this.reset(current());
      clear();
    };
    damage.onchange = () => {
      current().fighters[1].damage = +damage.value;
      damage.blur();
    };
    input("nextFrame").onclick = () => {
      speed.value = "0";
      frames++;
    };
    for (const select of bar.querySelectorAll("select"))
      select.onchange = () => select.blur();
  },
  advance() {
    if (frames) {
      frames--;
      return true;
    }
    phase += +speed.value;
    if (phase < 1) return false;
    phase--;
    return true;
  },
  step(g: Game, k: Set<string>) {
    const [a, b] = g.fighters,
      mode = input("dummy").value;
    if (meter.checked) a.meter = 100;
    const keys = new Set<string>();
    if (mode === "shield") keys.add("shield");
    if (mode === "dodge" && !b.cd && !b.stun && !b.roll) keys.add("dodge");
    const before = b.damage,
      wasFree = !b.stun && !b.impact;
    g.step(k, keys);
    if (b.damage > before) {
      if (!hits || gap > 25) {
        hits = 0;
        total = 0;
        escaped = false;
      } else if (gap || wasFree) escaped = true;
      total += b.damage - before;
      hits++;
      gap = 0;
    } else if (!b.stun && !b.impact) gap++;
    if (g.over || g.fighters.some((f) => f.lives < g.lives)) this.reset(g);
    const phase = a.wind
      ? "Start " + a.wind
      : a.active
        ? "Aktiv " + a.active
        : a.cd
          ? "Återhämtning " + a.cd
          : "Redo";
    input("stats").textContent =
      "Bild " +
      g.tick +
      "   ·   " +
      phase +
      "   ·   " +
      hits +
      (hits === 1 ? " träff / " : " träffar / ") +
      Math.round(total) +
      " %   ·   " +
      (escaped
        ? "Lucka i serien"
        : b.stun
          ? "Låst " + b.stun + " bilder"
          : "Fri");
  },
  draw(f: Fighter, x: number, y: number, z: number) {
    if (!input("boxes").checked) return;
    c.save();
    c.translate(x, y);
    c.scale(f.dir * z, z);
    c.lineWidth = 2;
    c.strokeStyle = "#79ffbb";
    c.fillStyle = "#23ff8c35";
    c.fillRect(-24, -76, 48, 76);
    c.strokeRect(-24, -76, 48, 76);
    if (f.active || f.wind === 1) {
      c.strokeStyle = "#ff5c74";
      c.fillStyle = "#ff365744";
      const a = arc(f);
      const spring = comboMove(f.action);
      if (spring && finishRoute(f.action) === "shot") {
        c.translate(0, -38);
        c.rotate(-f.finishPitch);
        for (const a of f.action === "spritz" ? [-0.29, 0, 0.29] : [0]) {
          c.save();
          c.rotate(a);
          const range = f.action === "disc" ? 255 : 525;
          c.fillRect(0, -2, range, 4);
          c.strokeRect(0, -2, range, 4);
          c.restore();
        }
      } else if (spring) {
        c.translate(0, -38);
        c.rotate(-f.finishPitch);
        c.translate(0, 38);
        c.beginPath();
        if (spring.radial) c.arc(0, -38, spring.reach, 0, Math.PI * 2);
        else
          c.rect(-8, -38 - spring.height, spring.reach + 8, spring.height * 2);
        c.fill();
        c.stroke();
      } else if (a) {
        const angle = arcAngle(a, f.age);
        for (const n of [0.28, 0.57, 0.82, 1]) {
          c.beginPath();
          c.arc(
            Math.cos(angle) * a.length * n,
            -42 - Math.sin(angle) * a.length * n,
            27,
            0,
            Math.PI * 2,
          );
          c.fill();
          c.stroke();
        }
      } else if (f.action !== "down") {
        const h = heavyMove(f),
          heavy = f.action === "heavy";
        const range = heavy
          ? h.reach
          : f.action === "hit"
            ? lightMoves(f.hero, f.owl)[f.lightIndex].reach
            : f.action === "grab"
              ? 82
              : f.action === "special"
                ? 158
                : 103;
        const height = heavy ? h.height : 86;
        c.fillRect(0, -height, range, height * 2);
        c.strokeRect(0, -height, range, height * 2);
      }
    }
    c.restore();
  },
};
