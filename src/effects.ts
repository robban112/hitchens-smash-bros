import { fx as c, oval, text } from "./arena";
import { bounds, type Fighter } from "./game";
const tau = 2 * Math.PI;
function shard(
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-length, 0);
  c.lineTo(0, width);
  c.lineTo(length * 0.4, 0);
  c.lineTo(0, -width);
  c.fill();
  c.restore();
}
function ring(
  x: number,
  y: number,
  r: number,
  color: string,
  width: number,
  start = 0,
  end = tau,
) {
  c.beginPath();
  c.arc(x, y, r, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export class Bursts {
  list: { x: number; y: number; big: boolean; age: number; kind: string }[] =
    [];
  add(f: Fighter, kind: string) {
    this.list.push({ x: f.x, y: f.y, big: f.big, age: 0, kind });
  }
  tick() {
    this.list = this.list.filter(
      (b) => ++b.age < (b.kind === "Utslagen!" ? 52 : 21),
    );
  }
  draw(X: (v: number) => number, Y: (v: number) => number, zoom: number) {
    for (const b of this.list) {
      const ko = b.kind === "Utslagen!",
        jump = b.kind === "Dubbelhopp";
      const t = b.age / (ko ? 52 : 21),
        p = 1 - (1 - t) ** 3;
      let x = X(b.x),
        y = Y(b.y) - (jump ? 0 : 45 * zoom);
      if (ko) {
        x =
          Math.abs(b.x) > bounds.side
            ? b.x < 0
              ? 140
              : 1460
            : Math.max(160, Math.min(1440, x));
        y =
          b.y < bounds.bottom
            ? 735
            : b.y > bounds.top
              ? 183
              : Math.max(194, Math.min(710, y));
      }
      c.save();
      c.translate(x, y);
      const hue = b.big ? "#ff6022" : "#00e6ff";
      c.globalAlpha = Math.min(1, (1 - t) * 2);
      if (jump) c.scale(zoom, 0.32 * zoom);
      if (ko) {
        let angle =
          b.y < bounds.bottom
            ? Math.PI / 2
            : b.y > bounds.top
              ? -Math.PI / 2
              : b.x > 0
                ? 0
                : Math.PI;
        shard(0, 0, angle, 620 * (1 - p) + 100, 62 * (1 - t), hue);
        shard(0, 0, angle, 520 * (1 - p) + 100, 31 * (1 - t), "white");
        for (let i = 0; i < 10; i++) {
          let a = (i * tau) / 10,
            r = 92 * p;
          oval(
            c,
            Math.cos(a) * r,
            Math.sin(a) * r,
            48 * (1 - t),
            48 * (1 - t),
            "#ffedcd",
          );
        }
      }
      let radius = ko ? 220 : jump ? 80 : 63;
      ring(0, 0, 1 + p * radius, hue, 12 * (1 - t));
      ring(0, 0, 1 + p * radius * 0.78, "white", 5 * (1 - t));
      for (let i = 0; i < (ko ? 40 : 14); i++) {
        let a = i * 2.4,
          r = p * radius * (0.54 + ((i * 7) % 11) * 0.1);
        shard(
          Math.cos(a) * r,
          Math.sin(a) * r,
          a,
          r * 0.6,
          ko ? 10 : 4,
          i % 2 ? hue : "#fff8b6",
        );
      }
      if (ko) {
        c.rotate(-0.16);
        c.scale(
          0.65 + Math.sin(Math.min(1, t * 5) * Math.PI) * 0.44 + p * 0.45,
          0.8 + p * 0.3,
        );
        text(c, "BOOM!", 0, 16, 72, "#ffde4f");
      }
      c.restore();
    }
  }
}
export function spell(
  f: Fighter,
  x: number,
  y: number,
  z: number,
  tick: number,
) {
  if (!f.anim && !f.charge) return;
  c.save();
  c.translate(x, y);
  c.scale(z * f.dir, z);
  const big = f.big,
    m = f.charge ? "golf" : f.action,
    bright = big ? "#ffdc62" : "#bcffff",
    color =
      f.hero === 2
        ? "#cd5cff"
        : f.hero === 3
          ? "#35ffc0"
          : big
            ? "#ff5417"
            : "#0feaff",
    edge = big ? "#ff2361" : "#6d38ff";
  const t = f.wind || f.charge ? 0 : 1 - f.anim / 10;
  c.lineCap = "round";
  c.shadowColor = color;
  c.shadowBlur = 10;
  if (f.wind || f.charge) {
    let r = f.charge ? 22 + f.charge * 0.7 : m === "beer" ? 80 : 38;
    for (let i = 0; i < 9; i++) {
      let a = tick * 0.22 + (i * tau) / 9;
      shard(
        30 + Math.cos(a) * r,
        -52 + Math.sin(a) * r,
        a + tick * 0.1,
        13,
        4,
        i % 2 ? color : bright,
      );
    }
    ring(30, -52, r, bright, 3, tick * 0.2, tick * 0.2 + 4);
    if (m === "beer" || (m === "down" && big))
      for (let i = 0; i < 13; i++)
        oval(
          c,
          23 + Math.sin(i * 8) * 30,
          -54 - ((tick * 3 + i * 11) % 69),
          5,
          5,
          "#fff5b4",
        );
  } else {
    c.globalAlpha = 1 - t * t;
    if (m === "nova" || m === "eclipse") {
      const nova = m === "nova",
        r = (nova ? 315 : 230) * Math.sqrt(t + 0.01);
      ring(0, -40, r, color, 16);
      ring(0, -40, r * 0.94, bright, 4);
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16 + t;
        if (nova)
          shard(
            Math.cos(a) * r,
            -40 + Math.sin(a) * r,
            a,
            54,
            10,
            i % 2 ? bright : color,
          );
        else
          ring(
            0,
            -40,
            r * (0.5 + i / 32),
            i % 2 ? bright : color,
            6,
            a,
            a + 0.9,
          );
      }
    } else if (f.hero >= 2 && m === "down") {
      for (let i = 0; i < 4; i++)
        ring(0, -43, 36 + i * 9, color, 4, t * 5 + i * 2, t * 5 + i * 2 + 3);
    } else if (f.hero === 2 && m === "dash") {
      for (let i = 0; i < 7; i++)
        ring(-145 + i * 24, -42, 46 - i * 4, i % 2 ? bright : color, 4);
    } else if (m === "special" && (f.hero === 2 || f.owl)) {
      ring(52, -40, 15 + 24 * t, color, 5);
    } else if (m === "beer") {
      for (let side of [-1, 1])
        for (let i = 0; i < 28; i++) {
          let r = i * 14,
            h =
              (24 + Math.sin(i * 32 + t * 9) * 13) * (1 + t) +
              50 * Math.exp(-Math.abs(i - t * 30) * 0.5);
          oval(c, r * side, -h / 2, 16, h * 0.58, "#ff9b00");
          oval(c, r * side, -h, 13, 10, "#fff5cc");
          oval(c, r * side, -h - 12 - (i % 5) * 7 * t, 4, 4, "white");
        }
    } else if (m === "down") {
      for (let i = 0; i < 17; i++) {
        let a = i * 2.4;
        if (big) {
          let xx = Math.cos(a) * 55,
            yy = -20 - (i % 5) * 14 - t * 94;
          oval(c, xx, yy, 7, 7, "#ffc347");
          ring(xx, yy, 7, "white", 2);
        } else
          oval(
            c,
            Math.cos(a) * (35 + t * 65),
            -33 + Math.sin(a) * 34 - t * 35,
            19 + t * 15,
            23 + t * 17,
            i % 2 ? "#492282ce" : "#9684ffba",
          );
      }
    } else if (m === "golf") {
      for (let i = 0; i < 6; i++)
        shard(
          128 + t * 148,
          -54 - t * 63 + i * 7,
          -0.26,
          172,
          7,
          i % 2 ? "#fff" : "#46ffb7",
        );
      oval(c, 135 + t * 148, -59 - t * 63, 14, 14, "white");
    } else if (big && m === "dash") {
      // A low dust wake follows the belly charge.
      for (let i = 0; i < 14; i++) {
        const x = -i * 12,
          y = -8 - i * (1 + Math.sin(i * 37 + t * 4)) * 2;
        oval(c, x, y, 9 + i, 9 + i, i % 2 ? "#ff9442" : "#ffe6ad");
      }
      for (let j = 0; j < 3; j++)
        ring(
          16 - j * 14,
          -40,
          55 + j * 6,
          j === 0 ? "white" : color,
          9 - j * 2,
          -1.34,
          1.34,
        );
    } else if (m === "dash") {
      for (let i = 0; i < 11; i++)
        shard(
          26 - i * 9,
          -12 - ((i * 17) % 78),
          0,
          100 + t * 56,
          6,
          i % 2 ? color : bright,
        );
      if (big) ring(20, -44, 67, bright, 10, -1.35, 1.35);
    } else if (big && m === "rise") {
      // A corkscrew of amber bubbles follows the rising axe.
      for (let i = 0; i < 30; i++) {
        const a = i * 0.64 + t * tau,
          x = Math.cos(a) * (68 - i),
          y = i * 6 - 94;
        oval(c, x, y, 11, 11, i % 3 ? "#ff9b18" : "#fff7c0");
        oval(c, x - 3, y - 4, 4, 3, "white");
      }
      ring(0, -54, 85, bright, 16, t * tau, t * tau + 4);
    } else if (m === "rise" || m === "upper") {
      for (let i = 0; i < 5; i++)
        shard(
          -46 + i * 25,
          -60 - t * 45,
          -1.57,
          100,
          10,
          i % 2 ? bright : color,
        );
      for (let i = 0; i < 3; i++)
        ring(
          0,
          -i * 43,
          48 + t * 20,
          i === 1 ? color : bright,
          6,
          t * 6 + i,
          t * 6 + i + 4,
        );
    } else if (m === "grab") {
      for (let i = 0; i < 6; i++)
        ring(i * 14, -46, 8, i % 2 ? bright : color, 4);
    } else {
      let radius = m === "special" ? 141 : m === "heavy" ? 126 : 89;
      let spin = m === "special",
        arc = spin ? 4 : 2.1;
      for (let i = 0; i < (big ? 1 : 3); i++) {
        let a = spin ? t * tau + i * 2 : -1.6 + t * 1.3;
        for (let [w, col] of [
          [big ? 34 : 15, edge],
          [big ? 23 : 9, color],
          [big ? 11 : 4, bright],
        ] as const)
          ring(0, -47, radius - 17 * i, col, w, a, a + arc);
      }
    }
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4,
        r = 34 + 88 * t;
      shard(
        33 + Math.cos(a) * r,
        -47 + Math.sin(a) * r,
        a,
        16,
        3,
        i % 2 ? color : bright,
      );
    }
  }
  c.restore();
}
