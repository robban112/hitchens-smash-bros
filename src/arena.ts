export const ctx = (id: string) =>
  document.querySelector<HTMLCanvasElement>("#" + id)!.getContext("2d")!;
export const bg = ctx("background"),
  fx = ctx("effects");
export function rect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 0,
) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
export function oval(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 7);
  c.fill();
}
export function text(
  c: CanvasRenderingContext2D,
  t: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  align: CanvasTextAlign = "center",
) {
  c.font = "italic 1000 " + size + "px Arial, sans-serif";
  c.textAlign = align;
  c.lineWidth = size * 0.14;
  c.lineJoin = "round";
  c.strokeStyle = "#19112c";
  c.strokeText(t, x, y);
  c.fillStyle = color;
  c.fillText(t, x, y);
}
export function arena() {
  let c = bg;
  function poly(col: string, ...pts: number[]) {
    c.fillStyle = col;
    c.beginPath();
    for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
    c.closePath();
    c.fill();
  }
  let sky = c.createLinearGradient(0, 0, 0, 900);
  ["#191640", "#7a467e", "#fd8770", "#ffcc7b", "#8b4960", "#211531"].forEach(
    (a, i) => sky.addColorStop(i / 5, a),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 1600, 900);
  oval(c, 800, 400, 187, 187, "#ffb96a66");
  oval(c, 800, 400, 152, 152, "#ffe398");
  for (let i = 0; i < 32; i++)
    oval(
      c,
      (i * 217) % 1650,
      180 + ((i * 73) % 270),
      30 + i * 3,
      2 + (i % 8),
      "#ffcfad45",
    );
  for (let i = 0; i < 19; i++) {
    let x = i * 93;
    poly("#a65e78", x - 170, 586, x, 350 + ((i * 53) % 117), x + 163, 586);
  }
  for (let i = -1; i < 12; i++) {
    let x = i * 153,
      y = 340 - ((x + 75 - 800) / 800) ** 2 * 210;
    rect(c, x, y, 155, 323, "#ae6266");
    rect(c, x, y, 155, 10, "#ffc386");
    rect(c, x, y + 14, 155, 11, "#753953");
    rect(c, x + 17, y + 44, 119, 280, "#592f50", 55);
    rect(c, x + 26, y + 54, 101, 279, "#ffac72", 51);
    rect(c, x + 26, y + 128, 101, 208, "#bc6165");
    rect(c, x - 14, y + 35, 28, 292, "#81425a");
    rect(c, x - 12, y + 35, 9, 292, "#ed9065");
    rect(c, x - 21, y + 27, 43, 24, "#cb6b5b");
    if (x < 590 || x > 1000) {
      let color = x < 800 ? "#164d96" : "#982644";
      rect(c, x - 3, y - 65, 6, 66, "#45213a");
      poly(color, x, y - 65, x + 84, y - 50, x, y - 23);
      poly(
        "#f7ab4d",
        x - 36,
        y + 11,
        x + 36,
        y + 11,
        x + 36,
        y + 158,
        x,
        y + 194,
        x - 36,
        y + 158,
      );
      poly(
        color,
        x - 32,
        y + 11,
        x + 32,
        y + 11,
        x + 32,
        y + 155,
        x,
        y + 187,
        x - 32,
        y + 155,
      );
      poly("#ffc767", x, y + 49, x + 19, y + 94, x, y + 134, x - 19, y + 94);
      poly(color, x, y + 74, x + 7, y + 95, x, y + 108, x - 7, y + 95);
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let x = 0; x < 1600; x += 8) {
      let y = 580 + i * 72 - ((x - 800) / 800) ** 2 * 154;
      rect(c, x, y, 9, 135, "#482041");
      rect(c, x, y, 9, 7, "#ed966b");
      for (let j = 0; j < 4; j++)
        oval(
          c,
          x,
          y + 17 + j * 14 + Math.random() * 7,
          4,
          6,
          ["#271533", "#773859", "#ffd185", "#ab4753", "#543466"][
            Math.floor(Math.random() * 5)
          ],
        );
    }
  }
  for (let x of [105, 1495]) {
    rect(c, x - 45, 500, 90, 300, "#361c37");
    rect(c, x - 36, 510, 14, 280, "#7c3b4e");
    poly("#462139", x - 74, 436, x + 74, 436, x + 35, 503, x - 35, 503);
    rect(c, x - 77, 427, 154, 15, "#ed9357");
    for (let j = 0; j < 9; j++) {
      let w = 57 - j * 5;
      poly(
        j > 4 ? "#fff59b" : "#ff9224",
        x - w,
        427,
        x - 20 + j * 6,
        270 + j * 14,
        x + w,
        427,
      );
    }
  }
  let shade = c.createLinearGradient(0, 0, 0, 900);
  shade.addColorStop(0, "#100d2b88");
  shade.addColorStop(0.4, "#200c2826");
  shade.addColorStop(1, "#100c29ef");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1600, 900);
}
export function platform(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  base = false,
) {
  let h = base ? 60 : 24;
  rect(c, x - w / 2 - 3, y, w + 6, h + 4, "#170f2b", 8);
  for (let i = 0, n = Math.round(w / 53); i < n; i++) {
    let l = x - w / 2 + (i * w) / n;
    rect(c, l, y + 4, w / n - 2, h - 4, i % 2 ? "#59354a" : "#704253", 4);
    rect(c, l, y + 3, w / n - 1, h * 0.45, i % 2 ? "#aa6860" : "#c47a61", 3);
  }
  rect(c, x - w / 2, y, w, 6, "#ffe495", 4);
  for (let a of [-1, 1])
    rect(c, x + a * (w / 2 - 12) - 8, y + 1, 16, h - 1, "#f1a949", 3);
}
