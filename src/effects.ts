import { fx as c, oval, text, rect } from "./arena";
import {
  arc,
  arcAngle,
  heavyMove,
  comboMove,
  finishRoute,
  lightMoves,
  bounds,
  type Fighter,
} from "./game";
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
      if (b.kind === "Skål!") {
        c.scale(zoom, zoom);
        ring(0, 0, 135 * p, "#ffd782", 6 * (1 - t));
        for (let i = 0; i < 24; i++) {
          const a = (tau * i) / 24,
            r = (105 + 25 * Math.cos(i * 5)) * p;
          oval(
            c,
            Math.cos(a) * r,
            Math.sin(a) * r + 33 * t * t,
            11 * (1 - t),
            14 * (1 - t),
            i % 2 ? "#fff0c8" : "#ffa227",
          );
        }
        c.restore();
        continue;
      }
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
  if (f.landing) {
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    c.globalAlpha = f.landing / 10;
    for (const d of [-1, 1])
      for (let i = 1; i < 6; i++)
        oval(
          c,
          d * (18 + i * (11 - f.landing) * 1.8),
          -i * 2,
          12,
          6,
          "#ffdb98",
        );
    c.restore();
  }
  if (f.reflect || f.armor || f.shiftFx || f.rage || f.marks) {
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    if (f.reflect || f.armor)
      for (let i = 0; i < 3; i++)
        ring(
          0,
          -45,
          60,
          f.reflect ? "#ffed91" : "#99eaff",
          5,
          tick * 0.09 + i * 2,
          tick * 0.09 + i * 2 + 1.6,
        );
    if (f.shiftFx)
      for (let j = 0; j < 20; j++) {
        const a = j * 2.4 + tick * 0.13,
          r = 16 + (12 - f.shiftFx) * 6;
        shard(
          Math.cos(a) * r,
          -47 + Math.sin(a) * r,
          a,
          21,
          6,
          j % 2 ? "#63ffc7" : "#34277a",
        );
      }
    for (let i = 0; i < f.rage + f.marks; i++)
      oval(c, -14 + i * 14, -108, 5, 5, f.rage ? "#ffbc26" : "#6fffff");
    c.restore();
  }
  if (!f.anim && !f.charge) return;
  c.save();
  c.translate(x, y);
  c.scale(z * f.dir, z);
  const big = f.big,
    m = f.charge ? "golf" : f.action,
    bright = big ? "#ffdc62" : "#bcffff",
    color =
      f.hero >= 4
        ? ["#ffce42", "#ff659f", "#6ddfff", "#51ffcb"][f.hero - 4]
        : f.hero === 2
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
  const spring = comboMove(m);
  if (spring && f.aimed) {
    c.translate(0, -38);
    c.rotate(-f.finishPitch);
    c.translate(0, 38);
    const paint = finishColors[f.owl ? 8 : f.hero];
    c.shadowColor = paint;
    if (f.wind) {
      const size = finishRoute(m) === "smash" ? spring.reach * 0.8 : 68;
      c.globalAlpha = 0.85;
      shard(size, -38, 0, 29, 5, paint);
      shard(size + 6, -38, 0, 17, 2, "white");
      c.globalAlpha = 1;
    }
    const route = finishRoute(m);
    if (route) {
      c.translate(0, -38);
      const u = (spring.wind - f.wind) / spring.wind;
      const age = Math.max(0, spring.duration - f.anim - spring.wind + 1);
      if (route === "shot") {
        if (f.wind) {
          c.translate(20 + u * 26, 0);
          c.scale(0.3 + u * 0.58, 0.3 + u * 0.58);
          drawVolley(f.owl ? 8 : f.hero, tick);
        } else if (age < 9) {
          c.globalAlpha = 1 - age / 9;
          ring(37, 0, 9 + age * 3, paint, 4);
        }
      } else {
        c.globalAlpha = f.wind
          ? 0.35 + u * 0.48
          : Math.max(0, 1 - age / (spring.active + 10));
        c.scale(0.44 + 0.56 * u, 0.44 + 0.56 * u);
        smashArt(m, paint, tick, age, spring.reach);
      }
      c.restore();
      return;
    }
  }
  if (spring && f.hero) {
    signature(f, spring, tick);
    c.restore();
    return;
  }
  if (spring) {
    const age = spring.duration - f.anim;
    const fade = Math.min(1, f.anim / 12, age / 5);
    c.globalAlpha = fade;
    c.translate(0, -38);
    c.shadowColor = "#ff7700";
    if (m === "wheel") {
      for (const s of [0, Math.PI]) {
        const a = s + age * 0.34;
        for (const [width, paint, r] of [
          [11, "#ff7218", 68],
          [4, "#fff4ae", 68],
          [2, "#ffb539", 80],
        ] as const) {
          c.strokeStyle = paint;
          c.lineWidth = width;
          c.beginPath();
          c.arc(0, 0, r, a - 2.25, a);
          c.stroke();
        }
        for (let i = 0; i < 5; i++)
          shard(
            Math.cos(a - i * 0.34) * 82,
            Math.sin(a - i * 0.34) * 82,
            a - i * 0.34 + 1.57,
            10,
            2,
            "#ffcd68",
          );
      }
    } else if (age >= 3) {
      for (let j = 0; j < 5; j++)
        shard(
          -72 - ((age * 9 + j * 31) % 68),
          -30 + j * 14,
          0,
          42 + j * 4,
          2,
          j % 2 ? "#ff9815" : "#fff7dd",
        );
      if (f.impact) {
        for (let j = 0; j < 11; j++)
          shard(
            61 + Math.cos((j * tau) / 11) * 25,
            Math.sin((j * tau) / 11) * 25,
            (j * tau) / 11,
            23,
            6,
            j % 2 ? "#fffac9" : "#ff8b21",
          );
        oval(c, 61, 0, 14, 14, "#fff4bb");
      }
    }
    c.restore();
    return;
  }
  const stroke = arc(f);
  if (stroke) {
    const age = stroke.frames + stroke.rest - f.anim,
      tip = arcAngle(stroke, age);
    c.translate(0, -42);
    if (f.wind) {
      c.globalAlpha = 0.6 * (1 - f.wind / stroke.wind);
      for (let i = 0; i < 5; i++)
        shard(
          Math.cos(tip) * 52,
          -Math.sin(tip) * 52,
          tick * 0.15 + i * 1.25,
          12,
          3,
          bright,
        );
    } else {
      c.globalAlpha = Math.max(0, Math.min(1, (stroke.frames + 4 - age) / 5));
      const tipX = Math.cos(tip) * stroke.length,
        tipY = -Math.sin(tip) * stroke.length;
      const start = arcAngle(stroke, age - 3);
      const offsets = f.hero === 3 ? [-17, -8, 0] : [0];
      for (const offset of offsets) {
        const r = stroke.length + offset;
        for (const [width, col] of [
          [f.big ? 23 : f.hero === 3 ? 6 : 13, color],
          [f.big ? 6 : 3, bright],
        ] as const) {
          c.beginPath();
          c.arc(0, 0, r, -start, -tip, tip > start);
          c.strokeStyle = col;
          c.lineWidth = width;
          c.stroke();
        }
      }
      c.rotate(-tip);
      if (f.hero === 2) {
        for (let i = 0; i < 6; i++)
          shard(
            stroke.length,
            0,
            (i * Math.PI) / 3 + tick * 0.1,
            24,
            7,
            i % 2 ? color : bright,
          );
        oval(c, stroke.length, 0, 9, 9, "#fff");
      } else {
        shard(stroke.length, 0, 0, f.big ? 57 : 47, f.big ? 10 : 5, bright);
      }
      c.rotate(tip);
      if (f.big)
        for (let i = 0; i < 5; i++)
          shard(tipX, tipY, i * 1.26 + tick * 0.1, 18, 4, color);
    }
    c.restore();
    return;
  }
  if (
    f.hero === 7 &&
    ["storm", "special", "dash", "down", "rise"].includes(m)
  ) {
    if (m === "dash" || m === "rise") {
      if (m === "rise") c.rotate(-Math.PI / 2);
      c.globalAlpha = Math.min(1, f.anim / 7);
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.strokeStyle = j % 2 ? bright : color;
        c.lineWidth = 4;
        c.ellipse(
          (tick * 7 + j * 47) % 235,
          m === "rise" ? 0 : -42,
          12,
          24 + j * 6,
          0,
          -1.7,
          1.8,
        );
        c.stroke();
      }
    }
    c.restore();
    return;
  }
  if (m === "car") {
    c.scale(Math.min(1, (43 - f.anim) / 7), 1);
    c.fillStyle = "#10111e";
    c.strokeStyle = "#818da1";
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-115, -63, 238, 47, 10);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-91, -62);
    c.lineTo(-53, -104);
    c.lineTo(42, -104);
    c.lineTo(83, -62);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#4a6582";
    c.fillRect(-48, -98, 82, 32);
    for (const j of [-71, 76]) {
      oval(c, j, -21, 23, 23, "#050719");
      ring(j, -21, 13, "#afbbc8", 6);
      shard(j, -21, tick * 0.55, 13, 4, "#fff");
    }
    c.fillStyle = "#fff6a2";
    c.fillRect(102, -55, 19, 10);
    c.fillStyle = "#ff3439";
    c.fillRect(-112, -52, 14, 12);
    for (let j = 0; j < 5; j++)
      oval(c, -119 - j * 14, -26 - j * 6, 7 + j * 3, 7 + j * 3, "#a3afbf88");
    c.restore();
    return;
  }
  if (m === "festival" || m === "grave") {
    const ice = m === "grave",
      t = f.wind ? 0 : 1 - f.anim / 20;
    for (let i = -6; i <= 6; i++) {
      const x = i * (ice ? 45 : 55),
        h = 90 + 70 * Math.cos(i * 2);
      if (ice) {
        shard(
          x,
          0,
          Math.PI / 2,
          f.wind ? 15 : 80 + h * Math.sin(t * Math.PI),
          20,
          color,
        );
        shard(
          x + 4,
          0,
          Math.PI / 2,
          f.wind ? 10 : 55 + h * Math.sin(t * Math.PI),
          6,
          "#efffff",
        );
      } else {
        const y = f.wind ? -190 - h : -Math.max(0, 190 + h - 490 * t);
        c.save();
        c.translate(x, y);
        c.rotate(i + t * 6);
        c.fillStyle = i % 2 ? "#45f9ce" : "#fd5084";
        c.fillRect(-9, -16, 18, 35);
        c.fillRect(-4, -30, 8, 14);
        c.fillStyle = "white";
        c.fillRect(-9, -8, 18, 11);
        c.restore();
        if (!y) ring(x, -8, t * 38, color, 4);
      }
    }
    c.restore();
    return;
  }
  if (m === "special" && f.hero === 0) {
    shard(44, -50, 0, 45, 5, color);
    c.restore();
    return;
  }
  if (m === "special" && f.hero === 6) {
    for (let i = 0; i < 19; i++) {
      ring(
        10 + i * 16,
        -48 + Math.sin(tick * 0.2 + i) * 6,
        9,
        i % 2 ? color : bright,
        4,
      );
    }
    c.restore();
    return;
  }
  if ((m === "heavy" || m === "hit") && f.hero >= 4) {
    const r =
      m === "heavy"
        ? heavyMove(f).reach
        : lightMoves(f.hero)[f.lightIndex].reach;
    const progress = f.wind
      ? 0
      : 1 -
        f.anim /
          (m === "heavy"
            ? heavyMove(f).recovery
            : lightMoves(f.hero)[f.lightIndex].duration);
    c.globalAlpha = Math.min(1, f.anim / 9);
    if (f.wind) ring(40, -50, 21, color, 4, tick * 0.25, tick * 0.25 + 4);
    else
      for (let j = 0; j < 3; j++)
        ring(
          0,
          -47,
          r - 14 * j,
          j === 1 ? bright : color,
          j === 1 ? 4 : 9,
          -1.1 + progress,
          0.58 + progress,
        );
    c.restore();
    return;
  }
  if (m === "special" && f.hero === 3 && !f.owl) {
    for (let j = 0; j < 4; j++)
      ring(0, -48, 32 + j * 36 + (tick % 14), color, 4);
    c.restore();
    return;
  }
  if (m === "heavy") {
    const h = heavyMove(f),
      t = 1 - f.anim / h.recovery,
      ready = 1 - f.wind / h.wind;
    const progress = Math.min(1, Math.max(0, 1 - f.wind / 6)) ** 2;
    c.globalAlpha = Math.min(1, f.anim / 9);
    if (f.hero === 2) {
      // Hammer head drops into the telegraphed landing area.
      c.save();
      c.translate(130, -172 + progress * 144);
      c.rotate(-0.25 * (1 - progress));
      c.scale(0.3 + 0.7 * ready, 0.3 + 0.7 * ready);
      c.fillStyle = "#692cbe";
      c.strokeStyle = bright;
      c.lineWidth = 4;
      for (const [x, y, w, h] of [
        [-6, -109, 12, 100],
        [-67, -26, 134, 52],
        [-76, -34, 19, 68],
        [57, -34, 19, 68],
      ]) {
        c.fillRect(x, y, w, h);
        c.strokeRect(x, y, w, h);
      }
      shard(8, 0, 0, 31, 20, "#ffbaff");
      c.restore();
      c.save();
      c.scale(1, 0.17);
      ring(130, -16, 25 + 48 * ready, color, 8);
      c.restore();
    } else if (f.wind) {
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8 + tick * 0.1,
          r = 72 - 50 * ready;
        shard(36 + Math.cos(a) * r, -49 + Math.sin(a) * r, a, 14, 3, bright);
      }
    }
    if (!f.wind) {
      if (f.big || f.hero === 2) {
        const center = f.big ? 88 : 130;
        for (let i = 0; i < 14; i++) {
          let d = (i - 7) * 12;
          shard(
            center + d,
            -6 - Math.sin(t * 3.14) * (21 + ((i * 37) % 70)),
            i + t * 5,
            15,
            7,
            i % 2 ? bright : color,
          );
          c.strokeStyle = color;
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(center, 0);
          c.lineTo(center + d * 0.52, 6);
          c.lineTo(center + d, 2 + (i % 4) * 3);
          c.stroke();
        }
      } else if (f.owl) {
        for (let i = 0; i < 6; i++)
          ring(
            35 + i * 31 + 40 * t,
            -48,
            32 + 6 * i,
            "#ccfff6",
            6,
            -1.23,
            1.23,
          );
      } else if (f.hero === 3) {
        for (const side of [-1, 1])
          for (let j = 0; j < 5; j++)
            shard(
              58 + j * 11,
              -42 + side * (18 + t * 34),
              side * 1.57,
              14,
              5,
              bright,
            );
      } else {
        for (const side of [-1, 1])
          for (const w of [11, 3]) {
            c.lineWidth = w;
            c.strokeStyle = w === 16 ? color : "white";
            c.beginPath();
            c.moveTo(35, -46 + side * 42);
            c.quadraticCurveTo(85, -46, 128, -46 - side * 43);
            c.stroke();
          }
      }
    }
    c.restore();
    return;
  }
  if (m === "hit" && f.hero >= 2) {
    const strike = lightMoves(f.hero, f.owl)[f.lightIndex];
    const stage = (strike.duration - f.anim) / strike.wind;
    c.globalAlpha = Math.min(1, f.anim / 7);
    if (f.hero === 2) {
      const r = Math.min(1, stage) * strike.reach;
      if (f.lightIndex === 2) {
        ring(0, -45, r, color, 10);
        ring(0, -45, r * 0.8, bright, 3);
      } else {
        oval(c, r * 0.82, -44, 17 + f.lightIndex * 8, 17, color);
        ring(r * 0.82, -44, 12, bright, 5);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a =
          (f.lightIndex === 1 ? -1 : 1) * (Math.min(1, stage) * 1.9 - 1);
        ring(
          0,
          -43,
          strike.reach - i * 11,
          i === 1 ? bright : color,
          5,
          a - 1.6,
          a,
        );
      }
    }
    c.restore();
    return;
  }
  if (m === "pounce" || m === "dive") {
    for (let i = 0; i < 5; i++)
      shard(
        -22,
        -32 - i * 9,
        Math.atan2(-f.vy, 9),
        58 + i * 4,
        3,
        i % 2 ? color : bright,
      );
    c.restore();
    return;
  }
  if (m === "nova" && f.wind) {
    ring(0, -46, 110, color, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      shard(Math.cos(a) * 102, -46 + Math.sin(a) * 102, a, 12, 4, bright);
    }
    for (const a of [f.wind * 0.36, f.wind * 0.05])
      shard(0, -46, a, 85, 5, bright);
  }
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
      for (let j = 1; j <= 3; j++) {
        c.save();
        c.globalAlpha = 0.48 / j;
        c.translate(-j * 43, 0);
        c.rotate(-0.16);
        oval(c, 0, -66, 22, 22, "#5623b9");
        oval(c, 0, -31, 17, 28, "#343098");
        shard(10, -67, -0.1, 17, 3, "#99faff");
        shard(-20, -48, 0, 42, 6, color);
        c.restore();
      }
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
    } else if (f.hero === 3 && m === "rise") {
      for (let i = -2; i <= 2; i++)
        shard(
          i * 17,
          -80 - t * 27,
          -Math.PI / 2 + i * 0.14,
          112,
          5,
          i % 2 ? color : bright,
        );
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

export function spiritField(
  f: Fighter,
  X: (x: number) => number,
  Y: (y: number) => number,
  z: number,
  tick: number,
) {
  const jade = "#48ffcc",
    gold = "#ffcf54";
  const storm = f.action === "storm";
  function pulse(x: number, y: number, echo: boolean) {
    c.save();
    c.translate(X(x), Y(y));
    c.scale(z, z);
    c.shadowColor = jade;
    c.shadowBlur = 10;
    if (echo) {
      oval(c, 0, 0, 38, 10, "#20e0b777");
      rect(c, -14, -65, 28, 66, "#572747", 6);
      for (const h of [-60, -32, -11]) rect(c, -17, h, 34, 5, gold, 2);
      for (const side of [-1, 1]) {
        shard(16 * side, -63, -Math.PI / 2 + side * 0.48, 22, 6, "#fff4c9");
        shard(7 * side, -44, side * 0.4, 7, 4, jade);
      }
      shard(0, -82 + Math.sin(tick * 0.1) * 4, Math.PI / 2, 14, 9, jade);
      c.lineWidth = 3;
      c.strokeStyle = gold;
      c.beginPath();
      c.arc(0, -82, 22, -Math.PI / 2, -Math.PI / 2 + (tau * f.totem) / 360);
      c.stroke();
    }
    if (
      f.anim &&
      (storm || f.action === "special" || (echo && f.action === "thunder"))
    ) {
      const r = f.action === "thunder" ? 108 : storm ? 285 : echo ? 145 : 205;
      const charge = f.wind ? 1 - f.wind / (storm ? 23 : 9) : 1;
      c.globalAlpha = f.wind ? 0.35 + charge * 0.55 : Math.min(1, f.anim / 14);
      c.lineWidth = 3;
      c.strokeStyle = jade;
      c.beginPath();
      c.ellipse(0, 0, r, 29, 0, 0, tau);
      c.stroke();
      for (let j = 0; j < 12; j++) {
        const a = tick * 0.04 + (j * tau) / 12;
        shard(Math.cos(a) * r, Math.sin(a) * 29, a, 10, 5, j % 2 ? gold : jade);
      }
      if (!f.wind) {
        for (let j = -2; j <= 2; j++) {
          const base = j * r * 0.43;
          const seed = j * 39 + Math.floor(tick / 4);
          const height = storm ? 470 : 180;
          const end = j === 0 ? (echo ? -95 : -108) : 0;
          c.beginPath();
          c.moveTo(base, end);
          for (let k = 1; k <= 12; k++) {
            const x = base + Math.sin(seed + k * 2.39) * (storm ? 24 : 12);
            const y = end - ((height + end) * k) / 12;
            c.lineTo(x, y);
            if (k === 4 || k === 9) {
              const d = Math.sin(seed + k) > 0 ? 1 : -1;
              c.lineTo(x + d * 30, y + 14);
              c.lineTo(x + d * 22, y + 21);
              c.lineTo(x + d * 49, y + 43);
              c.moveTo(x, y);
            }
          }
          c.lineJoin = "round";
          c.lineWidth = 8;
          c.strokeStyle = "#00cfa6";
          c.stroke();
          c.lineWidth = 3;
          c.strokeStyle = "#eefffe";
          c.stroke();
          oval(c, base, end, 16, 6, "#fbffea");
        }
      }
    }
    c.restore();
  }
  if (f.totem) pulse(f.totemX, f.totemY, true);
  pulse(f.x, f.y, false);
}

function signature(
  f: Fighter,
  move: NonNullable<ReturnType<typeof comboMove>>,
  tick: number,
) {
  const m = move.id,
    age = move.duration - f.anim,
    charge = Math.min(1, (age + 1) / move.wind),
    t = Math.max(0, Math.min(1, (age - move.wind + 2) / move.active)),
    drift = Math.max(0, age - move.wind),
    white = "#fffdef";
  c.globalAlpha = Math.max(
    0,
    Math.min(1, (move.active + 9 - drift) / 10, charge * 1.6),
  );
  c.shadowBlur = 5;
  c.lineJoin = "round";
  function path(
    fill: string,
    edge: string,
    width: number,
    ...points: number[]
  ) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  c.translate(0, -42);
  if (f.wind) {
    c.scale(0.24 + 0.54 * charge, 0.32 + 0.44 * charge);
  }
  switch (m) {
    case "quake":
      ring(10, 12, 105, "#ff6c17", 16, -2.4, -1.7 + 2.02 * charge);
      ring(10, 12, 111, white, 4, -2, -1.7 + 2.02 * charge);
      if (!f.wind)
        for (let i = 0; i < 7; i++) {
          const x = 38 + i * 20,
            h =
              (26 + 35 * Math.sin(i * 1.54) ** 2) *
              Math.min(1, t * 3) *
              (1 - 0.018 * drift);
          path("#9e3422", "#481e20", 4, x - 14, 42, x + 8, 42 - h, x + 15, 42);
          shard(x + 8, 43 - h * 0.67, 1.94, h * 0.6, 5, "#ffbc27");
          shard(x + drift, 30 - h - drift, 0.3 * i, 9, 5, "#ffd785");
        }
      break;
    case "keg":
      for (let i = 0; i < 11; i++) {
        const y = -39 + i * 8,
          x = 83 - y * y * 0.024;
        shard(x - 14, y, 0, 66 + 30 * Math.cos(i * 4), 10, "#ed8400");
        oval(c, x, y, 10 + 5 * Math.sin(i + tick * 0.5), 9, "#fff4b6");
        oval(c, x - 4 - drift * 3, y * 1.35, 4, 4, white);
      }
      break;
    case "rift":
      for (let j = 0; j < 3; j++) {
        const r = 156 - j * 30 - 32 * t,
          a = tick * 0.052 * (j === 1 ? -1 : 1);
        ring(0, 0, r, "#b463ff", 4);
        const points = [];
        for (let i = 0; i <= 6; i++) {
          const b = a + (i * tau) / 6,
            x = r * Math.cos(b),
            y = r * Math.sin(b);
          points.push(x, y);
          shard(x, y, b, 14, 7, white);
        }
        path("", "#f3abff", 2, ...points);
      }
      break;
    case "prism":
      for (let i = -1; i <= 1; i++)
        shard(
          102,
          i * 7,
          Math.PI + i * 0.09,
          f.wind ? 26 : 164,
          9,
          ["#5efcff", white, "#ff6aff"][i + 1],
        );
      path("#8751db", white, 3, 49, 0, 75, -40, 98, 0, 75, 40);
      shard(75, 0, 1.57, 24, 8, "#aaffff");
      break;
    case "rake":
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.translate(i * 10, i * 17);
        c.rotate(-0.43 + t * 0.66);
        path(
          "#76ffbd",
          "#09172c",
          4,
          15,
          -52,
          83,
          -25,
          115,
          3,
          92,
          31,
          66,
          42,
          88,
          3,
          70,
          -17,
        );
        shard(84, -9, 0.6, 43, 3, white);
        c.restore();
      }
      break;
    case "fang":
      for (const d of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = 32 + i * 16,
            y = d * (54 - 13 * t - i * 3);
          path(
            white,
            "#0abb86",
            3,
            x,
            y,
            x + 18,
            y - d * 4,
            x + 11,
            y - d * (i === 3 ? 37 : 16),
          );
        }
      break;
    case "aegis":
      c.translate(52 + 32 * t, 0);
      path(
        "#133170dd",
        "#ffc143",
        6,
        -27,
        -37,
        0,
        -52,
        33,
        -37,
        29,
        18,
        0,
        53,
        -26,
        18,
      );
      path("", "#ffefac", 8, 0, -35, 0, 30);
      path("", white, 7, -19, -12, 19, -12);
      break;
    case "verdict":
      for (let i = 0; i < 5; i++)
        shard(
          52 + i * 22,
          18,
          1.57,
          65 + 64 * Math.sin(i * 0.78) * charge,
          14,
          i % 2 ? white : "#ffbd12",
        );
      for (let i = 0; i < 4; i++) {
        const y = -30 - 2 * drift - 45 * Math.sin(i * 2);
        shard(47 + i * 32, y, 0, 13, 4, white);
        shard(47 + i * 32, y, 1.57, 20, 4, white);
      }
      break;
    case "fizz":
      for (let i = 0; i < 14; i++) {
        const x = 32 + 83 * Math.sin(i * 4) ** 2,
          y = 32 - ((i * 33 + drift * 4) % 156),
          r = 5 + (i % 5) * 3;
        oval(c, x, y, r, r, i % 2 ? "#ff519ccc" : "#39eedacc");
        ring(x, y, r, white, 2);
        oval(c, x - r * 0.3, y - r * 0.4, r * 0.25, r * 0.22, white);
      }
      break;
    case "cork": {
      const x = f.wind ? 68 : 165 + 55 * t;
      for (let i = -1; i <= 1; i++)
        shard(x - 28, i * 10, 0, x - 45, 6, i ? "#ff448b" : white);
      c.translate(x, 0);
      c.rotate(0.4 * t);
      const pts = [];
      for (let i = 0; i < 18; i++) {
        const r = i % 2 ? 19 : 38;
        pts.push(r * Math.cos((i * tau) / 18), r * Math.sin((i * tau) / 18));
      }
      path("#fff473", "#4e194d", 3, ...pts);
      path("#cd824e", "#471630", 3, -16, -10, 14, -13, 14, 13, -16, 10);
      break;
    }
    case "reap":
      for (let i = 0; i < 3; i++) {
        const a = tick * 0.16 + (i * tau) / 3;
        for (let j = 0; j < 14; j++)
          ring(
            0,
            0,
            94 + j * 3,
            j > 10 ? white : "#458eff",
            j + 1,
            a + j * 0.1,
            a + j * 0.1 + 0.17,
          );
        const x = 108 * Math.cos(a),
          y = 108 * Math.sin(a);
        oval(c, x, y, 13, 16, "#b3ffff");
        for (const d of [-1, 1]) oval(c, x + d * 5, y, 3, 5, "#091324");
      }
      break;
    case "glacier":
      for (let i = 0; i < 6; i++) {
        const x = 32 + i * 27,
          h = (57 + (i % 3) * 25) * Math.min(1, 3 * t + 0.22);
        path("#2366bd", "#b6ffff", 3, x - 16, 40, x + 32, 40 - h, x + 18, 40);
        path("#7aefff", "", 0, x, 38, x + 32, 40 - h, x + 18, 40);
      }
      break;
    case "roots":
      for (let i = 0; i < 4; i++) {
        const x = 38 + i * 33,
          h = (43 + 21 * (i % 2)) * charge * (0.48 + 0.52 * t);
        for (const d of [-1, 1]) {
          const line = [
            x - 16,
            42,
            x + d * (12 + 4 * Math.sin(i + tick * 0.24)),
            28,
            x - d * 6,
            42 - h * 0.7,
            x + d * 9,
            42 - h,
          ];
          path("", "#462526", 10, ...line);
          path("", "#94d842", 4, ...line);
          shard(x + d * 14, 27, d * 0.7, 15, 7, "#afff45");
        }
      }
      break;
    case "thunder":
      for (let i = 0; i < 3; i++) {
        const x = 49 + i * 45,
          points = [x + 30, -151];
        for (let j = 0; j < 9; j++)
          points.push(
            x + 16 * Math.sin(j * 4 + i + Math.floor(tick / 3)),
            j * 19 - 118,
          );
        path("", "#00bdac", 11, ...points);
        path("", white, 4, ...points);
      }
      break;
    case "gale":
    case "talon":
      for (let i = 0; i < (m === "gale" ? 14 : 4); i++) {
        c.save();
        if (m === "gale") {
          c.rotate((i * tau) / 14 + tick * 0.1);
          c.translate(83 + t * 34 + (i % 2) * 13, 0);
          c.rotate(0.48);
        } else {
          c.translate(62 + i * 7, -26 + i * 17);
          c.rotate(-0.8 + t * 1.1);
        }
        path(
          white,
          "#d19532",
          2,
          -12,
          -45,
          10,
          -16,
          9,
          17,
          -6,
          39,
          0,
          11,
          -11,
          19,
          -7,
          0,
          -15,
          6,
        );
        path("", "#ffc958", 2, -9, -35, 2, 3, -4, 30);
        c.restore();
      }
      break;
  }
}

const finishColors = [
  "#ffb339",
  "#ff6239",
  "#c278ff",
  "#42ffba",
  "#ffdb53",
  "#ff67a6",
  "#79cbff",
  "#45f3ce",
  "#ffe6ad",
];
function stroke(color: string, width: number, ...pts: number[]) {
  c.beginPath();
  c.lineJoin = "round";
  c.lineCap = "round";
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
export function drawVolley(style: number, tick: number) {
  const paint = finishColors[style],
    white = "#fffce0",
    ink = "#1b1234";
  c.shadowColor = paint;
  c.shadowBlur = 14;
  switch (style) {
    case 0:
      shard(-16, 0, 0, 60, 4, paint);
      shard(8, 0, Math.PI, 28, 5, white);
      stroke("#ffbc26", 4, -5, -9, -5, 9);
      ring(-17, 0, 5, white, 3);
      break;
    case 1:
      c.rotate(tick * 0.26);
      rect(c, -20, -16, 40, 32, ink, 8);
      rect(c, -18, -14, 36, 28, "#bc5921", 7);
      for (const x of [-13, 9]) rect(c, x, -16, 5, 32, "#ffcf55");
      oval(c, 0, 0, 5, 5, white);
      for (let j = 0; j < 7; j++)
        oval(c, Math.sin(j) * 18, -17 - (j % 3) * 3, 5, 5, white);
      break;
    case 2:
      for (let i = -1; i <= 1; i++)
        shard(-7, i * 8, 0.14 * i, 78, 7, i ? paint : white);
      c.rotate(tick * 0.15);
      ring(0, 0, 23, paint, 3);
      for (let i = 0; i < 4; i++) {
        c.rotate(tau / 4);
        shard(12, 0, Math.PI, 17, 5, white);
      }
      oval(c, 0, 0, 9, 9, "#d574ff");
      break;
    case 3:
      for (let i = 0; i < 7; i++)
        oval(
          c,
          -i * 9,
          Math.sin(tick * 0.33 + i) * 4,
          6,
          3,
          i % 2 ? ink : paint,
        );
      for (const d of [-1, 1])
        stroke(paint, 6, -6, 0, 13, 0, 9, d * 17, -7, d * 14);
      shard(8, 0, Math.PI, 22, 6, white);
      break;
    case 4:
      c.rotate(tick * 0.32);
      oval(c, 0, 0, 23, 23, "#203b8d");
      ring(0, 0, 22, "#ffe779", 4);
      stroke(white, 5, -12, 0, 12, 0);
      stroke(white, 5, 0, -12, 0, 12);
      for (let j = 0; j < 4; j++) {
        c.rotate(tau / 4);
        shard(23, 0, Math.PI, 7, 5, paint);
      }
      break;
    case 5:
      for (let j = 0; j < 6; j++)
        oval(
          c,
          -j * 9,
          Math.sin(tick * 0.24 + j) * 7,
          8 - j,
          8 - j,
          j % 2 ? "#4dfff0" : paint,
        );
      oval(c, 0, 0, 14, 14, "#fe4398");
      ring(0, 0, 14, white, 2);
      oval(c, 4, -5, 4, 4, white);
      break;
    case 6:
      for (let j = 0; j < 6; j++)
        shard(-j * 9, Math.sin(tick * 0.28 + j) * 8, 0, 22, 8 - j, "#d3215e");
      oval(c, 0, 0, 17, 17, "#55142e");
      ring(0, 0, 17, "#ff5577", 3);
      for (const d of [-1, 1]) shard(4, 6 * d, -d * 0.29, 11, 4, white);
      break;
    case 7:
      for (const d of [-1, 1])
        stroke(paint, 4, -64, 10 * d, -37, -5 * d, -41, 7 * d, 0, 0);
      oval(c, 0, 0, 23, 15, "#16cca2");
      for (const d of [-1, 1]) oval(c, 9, d * 6, 5, 3, ink);
      ring(0, 0, 20, white, 2, tick * 0.17, tick * 0.17 + 4);
      break;
    case 8:
      for (const d of [-1, 1])
        for (let j = 0; j < 5; j++)
          shard(18 - j * 9, d * (3 + j), -d * 0.48, 21, 5, white);
      stroke("#d4961f", 3, -52, 0, 23, 0);
      break;
  }
}
function smashArt(
  id: string,
  paint: string,
  tick: number,
  age: number,
  reach: number,
) {
  const white = "#fffbd6",
    u = Math.min(1, age / 7);
  c.translate(12 + u * 10, 0);
  switch (id) {
    case "ambush":
      for (const d of [-1, 1]) {
        stroke("#341654", 13, 11, d * 50, 88, -d * 43);
        stroke(paint, 7, 11, d * 50, 88, -d * 43);
        shard(56, -d * 4, -d * 0.86, 59, 4, white);
      }
      break;
    case "cleaver":
      ring(18, 19, 96, paint, 21, -2 + u, -0.6 + u * 1.1);
      ring(18, 19, 108, white, 5, -1.7 + u, -0.6 + u * 1.1);
      for (let j = 0; j < 7; j++)
        shard(
          50 + j * 12,
          56 - (j % 2) * 14,
          1.9,
          17 + u * 27,
          8,
          j % 2 ? paint : "#ffd04e",
        );
      break;
    case "collapse":
      c.translate(80, 0);
      c.rotate(-tick * 0.11);
      for (let i = 0; i < 3; i++) {
        c.rotate(tau / 3);
        ring(0, 0, 65 - u * 36, paint, 9, 0, 1.75);
        shard(65 - u * 28, 0, 0, 28, 7, white);
      }
      oval(c, 0, 0, 25 - u * 12, 25 - u * 12, "#190934");
      ring(0, 0, 25 - u * 12, white, 3);
      break;
    case "maul":
      for (const d of [-1, 1])
        for (let j = 0; j < 3; j++) {
          c.save();
          c.translate(16 + j * 6, d * (19 + j * 10));
          c.scale(1, d);
          stroke("#102437", 8, 0, 0, 39, -2, 64, -11 - u * 10);
          stroke(paint, 4, 0, 0, 39, -2, 64, -11 - u * 10);
          c.restore();
        }
      break;
    case "bastion":
      c.translate(65 + u * 12, 0);
      stroke(
        paint,
        12,
        -47,
        -37,
        0,
        -62,
        39,
        -37,
        30,
        27,
        0,
        62,
        -41,
        23,
        -47,
        -37,
      );
      stroke(white, 9, -25, -14, 20, -14);
      stroke(white, 9, 0, -41, 0, 32);
      for (let d of [-1, 1]) shard(0, 49 * d, d * 0.51, 60, 6, white);
      break;
    case "shaker":
      for (let i = 0; i < 17; i++) {
        const a = i * 2.39,
          r = 10 + u * 40 + (i % 3) * 6;
        const x = 75 + Math.cos(a) * r,
          y = Math.sin(a) * r;
        oval(c, x, y, 10, 10, i % 2 ? paint : "#23ded4");
        ring(x, y, 10, white, 2);
      }
      for (let i = -2; i <= 2; i++) shard(73, 14 * i, i * 0.32, 61, 6, white);
      break;
    case "execute":
      c.translate(67, 0);
      c.rotate(-1.3 + u * 2.3);
      ring(0, 0, 64, "#b91354", 22, -1.8, 1.4);
      ring(0, 0, 76, white, 4, -1.8, 1.4);
      for (let d of [-1, 1]) {
        shard(0, d * 11, -d * 0.38, 35, 7, "#ff2161");
        shard(10, d * 11, -d * 0.38, 18, 3, white);
      }
      break;
    case "stampede":
      c.translate(reach * 0.56, 0);
      for (const d of [-1, 1]) {
        ring(-14, d * 33, 27, paint, 10);
        ring(-14, d * 33, 16, white, 5, -2, 2);
        stroke(paint, 11, -22, d * 18, 16, d * 25, 48, d * 11, 48, 0);
        shard(18, d * 11, -d * 0.42, 18, 5, white);
      }
      break;
    case "typhoon":
      for (let j = 0; j < 6; j++) {
        const a = tick * 0.31 + j;
        c.save();
        c.translate(18 + j * 16, Math.sin(a) * 13);
        c.scale(0.38, 1);
        ring(0, 0, 22 + j * 7, j % 2 ? white : "#ffd758", 7, a, a + 4.8);
        c.restore();
      }
      break;
  }
}
