import { rect, oval } from "./arena";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export function drawShip(
  c: CanvasRenderingContext2D,
  floors: number[][],
  tick: number,
) {
  const ink = "#100f29",
    gold = "#ffbc51",
    rope = "#261c32",
    t = calm.matches ? 0 : tick;
  function line(col: string, w: number, ...points: number[]) {
    c.beginPath();
    c.strokeStyle = col;
    c.lineWidth = w;
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.stroke();
  }
  function sea(offset: number, amplitude: number, speed: number, fill: string) {
    const surface = (x: number) =>
      offset +
      amplitude *
        (0.7 * Math.sin(x * 0.012 + t * speed) +
          0.3 * Math.sin(x * 0.025 + t * speed * 1.6));
    c.beginPath();
    for (let x = -1450; x <= 1450; x += 10) c.lineTo(x, surface(x));
    c.strokeStyle = "#36bddd";
    c.lineWidth = 11;
    c.stroke();
    c.lineTo(1450, 900);
    c.lineTo(-1450, 900);
    c.closePath();
    const gradient = c.createLinearGradient(
      0,
      offset - amplitude,
      0,
      offset + amplitude,
    );
    gradient.addColorStop(0, "#168db2");
    gradient.addColorStop(0.52, fill);
    gradient.addColorStop(1, "#081832");
    c.fillStyle = gradient;
    c.fill();
    for (let x = -1400; x < 1400; x += 25) {
      const y = surface(x),
        foam = Math.max(0, (offset - y) / amplitude);
      if (foam > 0.17) {
        oval(c, x, y - 4, 17, foam * 10, "#b8faff");
        oval(c, x + 6, y - 14 - foam * 12, 4, 3, "#defaff");
      }
      line("#55d8ee55", 3, x, y + 18, x + 20, y + 19);
    }
  }
  c.save();
  const flash = (t + 310) % 360;
  if (!calm.matches && flash < 36) {
    c.save();
    c.globalAlpha = Math.min(1, (36 - flash) / 28);
    c.scale(Math.floor((t + 310) / 360) % 2 ? -1 : 1, 1);
    c.shadowColor = "#87ddff";
    c.shadowBlur = 22;
    const path = [
      545, -890, 476, -647, 534, -660, 417, -463, 488, -495, 356, -230,
    ];
    line("#81cbff", 13, ...path);
    line("#f3fcff", 5, ...path);
    line("#d7faff", 3, 481, -567, 576, -495, 553, -500, 666, -383);
    line("#d7faff", 2, 403, -323, 341, -287, 354, -298, 302, -222);
    rect(c, -1500, -1200, 3000, 2200, "#b7dfff26");
    c.restore();
  }
  sea(-14, 102, 0.036, "#115083");
  sea(17, 89, 0.051, "#0a345e");
  // Shrouds, ratlines and the weathered mainsail sit behind the playable spars.
  for (const d of [-1, 1]) {
    line(rope, 5, 0, -508, 510 * d, 0);
    line(rope, 4, 0, -485, 318 * d, 0);
    line(rope, 4, 0, -485, 226 * d, 0);
    for (let i = 1; i < 13; i++)
      line(
        rope,
        3,
        (226 * d * i) / 13,
        -485 + (i * 485) / 13,
        (318 * d * i) / 13,
        -485 + (i * 485) / 13,
      );
  }
  rect(c, -15, -550, 30, 554, ink, 7);
  rect(c, -10, -548, 10, 548, "#70434b");
  const flutter = 11 * Math.sin(t * 0.07);
  c.beginPath();
  c.moveTo(-168, -369);
  c.lineTo(168, -369);
  c.quadraticCurveTo(127 + flutter, -250, 182, -149);
  c.quadraticCurveTo(0, -201, -182, -149);
  c.quadraticCurveTo(-132 + flutter, -250, -168, -369);
  c.fillStyle = "#211b39";
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 6;
  c.stroke();
  for (const d of [-1, 1]) line("#aca4bf", 12, -64 * d, -308, 64 * d, -212);
  oval(c, 0, -270, 50, 43, "#cbc5ce");
  rect(c, -26, -241, 52, 21, "#cbc5ce", 5);
  for (const d of [-1, 1]) {
    oval(c, 21 * d, -267, 14, 12, ink);
    line(ink, 4, 9 * d, -232, 9 * d, -219);
  }
  oval(c, 0, -248, 5, 7, ink);
  line(ink, 14, -183, -370, 183, -370);
  c.beginPath();
  c.moveTo(0, -545);
  c.bezierCurveTo(-74, -585 + flutter, -76, -512, -199, -542 + flutter);
  c.lineTo(-142, -502 + flutter);
  c.lineTo(-184, -463 + flutter);
  c.bezierCurveTo(-86, -431, -61, -510 + flutter, 0, -477);
  c.fillStyle = "#c4244c";
  c.fill();
  c.lineWidth = 5;
  c.stroke();
  oval(c, 0, -554, 11, 11, gold);
  // Curved hull and illuminated gun ports.
  c.beginPath();
  c.moveTo(-546, 0);
  c.lineTo(546, 0);
  c.quadraticCurveTo(504, 202, 210, 215);
  c.lineTo(-352, 215);
  c.closePath();
  c.fillStyle = "#40223a";
  c.fill();
  c.save();
  c.clip();
  for (let i = 1; i < 7; i++) line("#713946", 5, -550, i * 26, 550, i * 26);
  for (let i = -5; i <= 5; i++) {
    oval(c, i * 89, 60, 21, 21, ink);
    oval(c, i * 89, 60, 16, 16, gold);
    oval(c, i * 89, 60, 11, 11, "#ff7b32");
    line(ink, 4, i * 89, 44, i * 89, 76);
  }
  c.restore();
  for (const d of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      rect(c, d * (40 + i * 52) - 4, -37, 8, 39, rope);
    line(rope, 9, 0, -38, d * 520, -38);
    rect(c, d * 516 - 6, -91, 12, 92, ink);
    rect(c, d * 516 - 16, -107, 32, 41, ink, 6);
    c.save();
    c.shadowColor = "#ff8e1c";
    c.shadowBlur = 28;
    rect(c, d * 516 - 10, -100, 20, 26, "#ffe273", 4);
    c.restore();
  }
  floors.forEach(([x, w, h], i) => {
    const l = x - w / 2;
    if (i) {
      for (const d of [-1, 1]) {
        const anchor = x + d * (w / 2 - 13);
        line("#261c32a6", 3, anchor, -h, 0, -499);
      }
    }
    rect(c, l, -h, w, i ? 22 : 30, ink, 4);
    rect(c, l + 3, -h + 6, w - 6, i ? 11 : 19, "#a35339");
    rect(c, l, -h, w, 6, i ? "#9dfbff" : gold, 3);
    for (const d of [-1, 1])
      for (let n = 0; n < 3; n++)
        rect(c, x + d * (w / 2 - 10 - n * 5) - 2, -h, 4, 20, "#fbd08b", 2);
  });
  sea(128, 62, 0.062, "#092443");
  c.beginPath();
  for (let i = 0; i < 215; i++) {
    const x = ((i * 167 + 2200 - ((t * 7) % 2200)) % 2200) - 1100,
      y = ((i * 73 + t * 18) % 1100) - 850;
    c.moveTo(x, y);
    c.lineTo(x - 7, y + 18);
  }
  c.strokeStyle = "#b3eeff44";
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}
