import { items } from "./game";
import { oval, text } from "./arena";

// Each silhouette is drawn on a 64-unit grid. Bake once for the arena and guide.
const colors = [
  "#ff426c",
  "#ff601e",
  "#4baeff",
  "#4affb8",
  "#bb67ff",
  "#ffb02d",
  "#bba8ff",
  "#ff4b37",
  "#38edff",
  "#ffde3d",
];
const hints = [
  "Tar bort 30 procentenheter skada.",
  "Ger 50 % mer skada i 10 s.",
  "Gör dig osårbar i 5 s.",
  "Hoppa fritt i 8 s.",
  "Fyller på 40 % av din kraftmätare.",
  "Dubbel storlek och hårdare knuffar i 10 s.",
  "Gör dig nästan osynlig i 8 s.",
  "Kasta med I för en explosiv träff.",
  "Fryser motståndaren i 2 s.",
  "Återställer ett förlorat liv.",
];
function icon(id: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.scale(3, 3);
  c.lineJoin = "round";
  c.lineCap = "round";
  const dark = "#1a1033",
    gold = "#ffbf27",
    ice = "#f4ffff";
  function path(d: string, fill: string, w = 3, stroke = dark) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (w) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function line(d: string, color: string, w = 3) {
    path(d, "", w, color);
  }
  function dot(x: number, y: number, r: number, color: string) {
    oval(c, x, y, r, r, color);
  }
  switch (id) {
    case 0:
      path("M23 15H41V24C66 37 52 59 32 59S-2 37 23 24Z", "#d4feff");
      path("M14 35Q21 29 32 34T50 34C56 60 8 64 14 35", "#f41859", 0);
      path("M21 6H43L40 17H24Z", "#cb6b2b");
      path("M20 13H44V20H20Z", gold);
      line("M32 33V49M24 41H40", ice, 6);
      dot(19, 31, 2, ice);
      break;
    case 1:
      path(
        "M13 54Q-1 40 14 19L16 32Q28 24 24 4Q45 13 42 30L50 17Q67 44 45 56Q30 64 13 54Z",
        "#ff451a",
      );
      path("M17 49L28 30L32 39L44 25L48 46L34 57Z", "#ffad0a", 0);
      path("M15 43L27 29L33 33L40 26L49 35L38 51H25Z", "#ffef9d");
      line("M28 31L33 38M38 29L43 35", dark, 2);
      break;
    case 2:
      path("M32 4Q44 13 56 13Q56 47 32 60Q8 47 8 13Q22 12 32 4Z", gold);
      path("M32 12L49 18Q47 39 32 51Q17 40 15 18Z", "#256aec", 2);
      path("M32 13L16 19Q18 38 32 50Z", "#55ceff", 0);
      path("M32 16L36 27L46 31L36 34L32 45L28 34L18 31L28 27Z", ice, 0);
      break;
    case 3:
      path("M25 12L46 16L41 40Q58 39 59 53L20 57L17 48Z", "#0bb485");
      path("M20 9L49 13L47 22L19 18Z", gold);
      path(
        "M28 46Q13 47 10 38L17 37Q8 35 6 26L15 27Q6 21 5 9Q30 17 33 30Z",
        ice,
      );
      line("M15 27L25 31M17 37L24 38", "#72b2cb");
      line("M22 51L53 48", gold, 4);
      break;
    case 4:
      path("M5 22L17 7H47L59 22L32 59Z", "#843aff");
      path(
        "M6 22L18 8H46L58 22H6L32 58L21 23L32 8L44 22L32 58L58 22Z",
        "#d395ff",
        2,
        "#6632bc",
      );
      path("M32 12L19 35H29L26 51L46 25H35L40 12Z", "#fff662", 2);
      break;
    case 5:
      path("M39 22Q64 15 57 39Q54 49 40 49Z", "#fff2c2");
      path("M44 28Q57 24 49 39L44 40Z", "#91421c", 2);
      path("M10 19H46V56H10Z", "#ff920d");
      path("M8 50H48V58H8Z", "#ffeabc");
      path(
        "M9 29Q0 21 10 14Q13 3 23 10Q32 0 42 12Q58 12 46 25H21Q18 39 13 32L13 25Z",
        ice,
      );
      path("M24 46V36H19L29 25L40 36H35V46Z", "#fff6aa", 2);
      break;
    case 6:
      path(
        "M5 51Q14 42 13 25Q15 6 34 5Q52 8 52 26Q52 46 59 53L44 48L35 59L25 49L16 57L18 46Z",
        "#ae8afa",
      );
      path("M20 30Q19 11 33 13Q47 14 46 32Q32 41 20 30Z", "#28165a", 2);
      line("M25 24L29 26M40 24L36 26", "#90fffa", 4);
      path("M33 35L39 41L33 47L27 41Z", "#59ffeb", 2);
      line("M5 31L12 31M2 41L10 41", "#f2dcff", 3);
      break;
    case 7:
      line("M33 20Q27 5 48 10", dark, 6);
      line("M33 20Q27 5 48 10", "#ffb945", 2);
      path(
        "M47 13L44 3L51 7L58 4L55 12L60 17L50 15L46 21Z",
        "#ffef55",
        2,
        "#d33f1e",
      );
      path("M15 17H46Q55 36 46 57H15Q6 36 15 17Z", "#e53b26");
      line("M22 20L20 47M40 20L42 47", "#91211c", 3);
      path("M11 18H49V25H11Z M11 49H49V56H11Z", "#91a3c4", 2);
      path("M26 44V39Q15 29 30 28Q45 29 35 39V44Z", ice, 1.5);
      dot(27, 35, 2, dark);
      dot(34, 35, 2, dark);
      break;
    case 8:
      dot(32, 32, 28, dark);
      dot(32, 32, 25, "#30ecff");
      dot(32, 32, 21, "#1975cb");
      for (let j = 0; j < 6; j++) {
        c.save();
        c.translate(32, 32);
        c.rotate((j * Math.PI) / 3);
        line("M0 0V-19M-6 -15L0 -10L6 -15", ice, 3.5);
        c.restore();
      }
      dot(21, 12, 2.4, ice);
      break;
    case 9:
      path("M5 16L20 29L32 6L44 29L59 16L51 50H13Z", gold);
      path("M10 48H54V56H10Z", "#ffe26a");
      path("M32 44C8 28 26 21 32 29C39 21 56 28 32 44Z", "#ff3863", 2);
      for (let [x, y] of [
        [6, 16],
        [32, 7],
        [58, 16],
      ]) {
        dot(x, y, 5, dark);
        dot(x, y, 3.5, "#fff78a");
      }
      break;
  }
  return canvas;
}
export const icons = items.map((_, i) => icon(i));
export function showGuide(target: HTMLElement) {
  items.forEach((name, i) => {
    const row = document.createElement("div"),
      title = document.createElement("b"),
      desc = document.createElement("span");
    title.textContent = name;
    desc.textContent = hints[i];
    row.append(icons[i], title, desc);
    target.append(row);
  });
}
export function drawDrop(
  c: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  z: number,
  tick: number,
) {
  const size = Math.max(42, Math.min(82, 54 * z)),
    color = colors[id];
  const hover = Math.sin(tick * 0.075) * size * 0.06;
  oval(c, x, y + 29 * z, size * 0.39, 4, "#10082880");
  y += hover;
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 14;
  c.drawImage(icons[id], x - size / 2, y - size / 2, size, size);
  c.restore();
  text(c, items[id], x, y - size * 0.59, Math.max(16, 14 * z), "#fff9db");
}
export function drawBarrel(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  tick: number,
  d: number,
) {
  c.save();
  c.translate(x, y);
  c.rotate(tick * 0.19 * d);
  const r = Math.max(17, 24 * z);
  c.drawImage(icons[7], -r, -r, r * 2, r * 2);
  c.restore();
}
