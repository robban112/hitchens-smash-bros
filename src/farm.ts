import { rect, oval } from "./arena";
import { wheel, wheelAngle } from "./game";

export function drawFarm(
  c: CanvasRenderingContext2D,
  floors: number[][],
  tick: number,
) {
  const timber = "#703c30",
    edge = "#392538",
    brass = "#ffa538";
  function beam(x: number, y: number, w: number, h: number) {
    rect(c, x, y, w, h, edge, 4);
    rect(c, x + 3, y + 3, w - 6, h - 6, timber, 2);
    rect(c, x + 3, y + 3, w - 6, 3, "#d88646", 2);
  }
  function bolt(x: number, y: number) {
    oval(c, x, y, 5, 5, edge);
    oval(c, x, y - 1, 3, 3, "#ffcf6a");
  }
  c.save();
  c.translate(0, -wheel.height);
  for (const d of [-1, 1]) {
    c.save();
    c.rotate(d * 0.51);
    beam(-15, 0, 30, 290);
    c.restore();
  }
  c.rotate(-wheelAngle(tick));
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    if (i % 2 === 1) beam(0, -9, 197, 18);
    beam(181, -10, 62, 20);
    rect(c, 210, -6, 29, 8, "#af6236");
  }
  function band(radius: number, width: number, color: string) {
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  band(191, 35, edge);
  band(191, 28, "#984729");
  band(202, 4, "#ec9850");
  band(182, 4, "#e9974a");
  band(134, 11, edge);
  band(134, 6, "#b56b38");
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    bolt(192, 0);
  }
  oval(c, 0, 0, 52, 52, edge);
  band(43, 10, brass);
  band(29, 12, timber);
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    bolt(29, 0);
  }
  oval(c, 0, 0, 16, 16, brass);
  oval(c, -4, -4, 7, 6, "#ffe988");
  c.restore();
  // Spray follows the paddle tips as they emerge beneath the bridge.
  for (let i = 0; i < 38; i++) {
    const u = ((tick + i * 23) % 49) / 49,
      x = -81 - u * (48 + (i % 7) * 14),
      y = 55 + u * 52 - Math.sin(u * Math.PI) * (33 + (i % 5) * 11);
    oval(c, x, y, 2 + (i % 4), 3 + (i % 5), i % 2 ? "#faffff" : "#80eeff");
  }
  for (let i = 0; i < 8; i++)
    oval(
      c,
      Math.sin(i * 53) * 99,
      68 + i * 4,
      24 + 14 * Math.cos(i + tick * 0.07),
      3,
      "#f1ffffc9",
    );
  for (let i = -2; i <= 2; i++) {
    const x = i * 246;
    beam(x - 14, 0, 28, 64);
    for (let j = 0; j < 4; j++)
      oval(
        c,
        x + Math.sin(j + tick * 0.03) * 7,
        62 + j * 4,
        33 - j * 5,
        3,
        j % 2 ? "#edffffcd" : "#239fbbcd",
      );
    bolt(x, 37);
  }
  floors.forEach(([x, w, h], i) => {
    const l = x - w / 2,
      y = -h;
    if (i >= floors.length - wheel.seats) {
      oval(c, x, y + 14, 16, 16, edge);
      oval(c, x, y + 14, 11, 11, "#258e93");
      bolt(x, y + 20);
    }
    beam(l, y, w, i ? 19 : 31);
    rect(c, l + 2, y, w - 4, 6, i > 4 ? "#83ffff" : "#ffe6a3", 2);
    for (let k = 1; k < w / 46; k++)
      rect(c, l + k * 46, y + 6, 2, i ? 8 : 18, edge);
    for (const side of [-1, 1]) {
      const end = x + side * (w / 2 - 12);
      rect(
        c,
        end - 7,
        y + 1,
        14,
        i ? 17 : 28,
        i > 4 ? "#15667b" : "#b46627",
        2,
      );
      bolt(end, y + 10);
    }
  });
  for (let i = 0; i < 29; i++) {
    const x = ((i * 173 + tick * 0.53) % 1560) - 780,
      y = -490 + ((i * 59) % 526) + Math.sin(tick * 0.026 + i) * 13;
    oval(c, x, y, 2 + (i % 3), 1.8, "#fff8a8ca");
  }
}
