import { Bursts, spell } from "./effects";
import "./style.css";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Game, floors, items, lightMoves, type Fighter } from "./game";
import { animateLight } from "./weapon";
import { arena, fx as c, bg, rect, text, oval, platform } from "./arena";
const el = (s: string) => document.getElementById(s)!;
const dialog = document.querySelector("dialog")!;
const menu = el("menu"),
  overlay = el("overlay"),
  start = el("start") as HTMLButtonElement,
  mode = el("mode") as HTMLSelectElement,
  stocks = el("stocks") as HTMLSelectElement;
for (let n = 1; n <= 9; n++) stocks.add(new Option(String(n), String(n)));
stocks.value = "3";
document.querySelector("tbody")!.innerHTML = [
  "Rörelse|W A S D|Vänster spak",
  "Hoppa / dubbelhoppa|Mellanslag × 2|A / ✕ × 2",
  "Lätt attack · tryck i följd|J|X / □",
  "Special|K|B / ○",
  "Tung attack|L|Y / △",
  "Sköld|Skift|LT / L2",
  "Undvik|E|RT / R2",
  "Grepp|U|LB / L1",
  "Kasta tunna|I|RB / R1",
  "Ultimat|Q|LT + RT / L2 + R2",
]
  .map((row) => "<tr><td>" + row.split("|").join("</td><td>") + "</td></tr>")
  .join("");
let big = false,
  game = new Game(),
  state = "menu",
  last = 0,
  acc = 0,
  clock = 0,
  keys = new Set<string>(),
  prevPad = new Set<string>();
let labels: { x: number; y: number; t: string; ttl: number }[] = [];
let audio: AudioContext | undefined;
function tone(freq: number, end: number, len = 0.14) {
  if (!audio) return;
  let osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + len);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + len);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + len);
}
function choose(v: boolean) {
  big = v;
  el("tank").classList.toggle("on", big);
  el("rogue").classList.toggle("on", !big);
}
el("tank").onclick = () => choose(true);
el("rogue").onclick = () => choose(false);
choose(false);
let jumpPresses = 0,
  lightPresses = 0;
const bursts = new Bursts();
function event(f: Fighter, t: string) {
  if (t === "Utslagen!" || t === "Dubbelhopp" || t.startsWith("+"))
    bursts.add(f, t);
  if (t === "Utslagen!") {
    tone(170, 24, 0.55);
    tone(81, 19, 0.65);
    return;
  }
  if (t === "Dubbelhopp") {
    tone(330, 910);
    return;
  }
  labels.push({ x: f.x, y: f.y + 124, t, ttl: 45 });
  if (t === "Block!" || t === "Parering!") {
    tone(t === "Block!" ? 510 : 1020, 220, 0.19);
    return;
  }
  tone(t.startsWith("+") ? 230 : 610, 52);
}
function play() {
  if (start.disabled) return;
  audio ??= new AudioContext();
  audio.resume();
  tone(260, 650);
  game = new Game(big, +stocks.value, event, mode.selectedIndex);
  state = "play";
  menu.hidden = overlay.hidden = true;
  el("help").textContent = "Ⅱ  Paus";
  labels = [];
  bursts.list = [];
  jumpPresses = 0;
  lightPresses = 0;
  keys.clear();
  (document.activeElement as HTMLElement)?.blur();
}
function pause(over = false) {
  if (state !== "play") return;
  state = over ? "over" : "paused";
  jumpPresses = lightPresses = 0;
  keys.clear();
  overlay.hidden = false;
  el("resume").hidden = over;
  el("message").textContent = over
    ? game.fighters.every((f) => !f.lives)
      ? "Oavgjort!"
      : (game.fighters.find((f) => f.lives)!.big ? "Phille" : "Bobban") +
        " vinner!"
    : "Paus";
  if (over) tone(220, 880, 0.55);
}
function resume() {
  if (state === "paused") {
    overlay.hidden = true;
    state = "play";
  }
}
el("help").onclick = () => {
  if (state === "play") pause();
  else dialog.showModal();
};
el("resume").onclick = resume;
start.onclick = el("again").onclick = play;
el("back").onclick = () => {
  state = "menu";
  menu.hidden = false;
  overlay.hidden = true;
  el("help").textContent = "⌨  Kontroller";
};
const bindings: Record<string, string> = {
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Space: "jump",
  KeyJ: "hit",
  KeyK: "special",
  KeyL: "heavy",
  ShiftLeft: "shield",
  ShiftRight: "shield",
  KeyE: "dodge",
  KeyQ: "ult",
  KeyU: "grab",
  KeyI: "use",
};
window.onkeydown = (e) => {
  if (dialog.open) return;
  if (e.code === "Escape" && !e.repeat) {
    if (state === "play") pause();
    else resume();
    return;
  }
  if (
    state === "menu" &&
    !e.repeat &&
    !(e.target instanceof HTMLSelectElement)
  ) {
    if (["ArrowLeft", "ArrowRight"].includes(e.code)) choose(!big);
    if (e.code === "Enter" && e.target === document.body) play();
  }
  if (state === "play" && bindings[e.code]) {
    if (e.code === "KeyJ" && !e.repeat)
      lightPresses = Math.min(2, lightPresses + 1);
    if (e.code === "Space" && !e.repeat)
      jumpPresses = Math.min(2, jumpPresses + 1);
    keys.add(bindings[e.code]);
    e.preventDefault();
  }
};
window.onkeyup = (e) => keys.delete(bindings[e.code]);
window.onblur = () => pause();
function pad(index: number) {
  let p = Array.from(navigator.getGamepads?.() ?? []).filter(Boolean)[index],
    k = new Set<string>();
  if (!p) return k;
  [
    "jump",
    "special",
    "hit",
    "heavy",
    "grab",
    "use",
    "shield",
    "dodge",
    "",
    "pause",
  ].forEach((a, i) => {
    if (p.buttons[i]?.pressed) k.add(a);
  });
  if (k.has("shield") && k.has("dodge")) {
    k.delete("shield");
    k.delete("dodge");
    k.add("ult");
  }
  ["up", "down", "left", "right"].forEach((d, i) => {
    if (
      p.buttons[12 + i]?.pressed ||
      p.axes[i < 2 ? 1 : 0] * (i % 2 ? 1 : -1) > 0.38
    )
      k.add(d);
  });
  return k;
}
arena();
const renderer = new T.WebGLRenderer({
  canvas: el("models"),
  alpha: true,
  antialias: true,
});
renderer.setSize(1600, 900, false);
const camera = new T.OrthographicCamera(-800, 800, 450, -450, 1, 3000);
camera.position.z = 1500;
let scene = new T.Scene(),
  light = new T.DirectionalLight(0xffeed9, 2.4),
  rim = new T.DirectionalLight(0xff9459, 3);
light.position.set(-4, 6, 6);
rim.position.set(1, 4, -4);
scene.add(light, rim, new T.HemisphereLight(0xfffaff, 0xffcded, 1.8));
const loader = new GLTFLoader();
async function model(name: string) {
  const obj = (await loader.loadAsync("/" + name + ".glb")).scene;
  scene.add(obj);
  let get = (id: string) => obj.getObjectByName(name + id)!;
  const shoulder = get("Arm").position.clone();
  return (x: number, y: number, scale: number, dir: number, f?: Fighter) => {
    let walk = f && Math.abs(f.vx) > 1 ? Math.sin(clock * 15) * 0.64 : 0;
    let a = f?.action,
      charging = f?.charge || 0,
      alt =
        charging ||
        (f?.anim &&
          (a === "beer" ||
            a === "golf" ||
            (name === "phille" && a === "down")));
    obj.position.set(x - 800, 450 - y, 0);
    obj.scale.set(
      dir * scale,
      scale * (1 + 0.013 * Math.sin(clock * 4)),
      scale,
    );
    obj.rotation.y = dir * 0.25;
    obj.rotation.z = f?.roll ? dir * f.roll * 0.52 : f?.stun ? -0.3 * dir : 0;
    if (f?.flip && !f.stun) {
      const angle = (dir * 2 * Math.PI * f.flip) / 22;
      obj.rotation.z = angle;
      obj.position.x += scale * 1.35 * Math.sin(angle);
      obj.position.y += scale * 1.35 * (1 - Math.cos(angle));
    }
    get("Arm").rotation.z = f?.blocking
      ? 0.5
      : charging
        ? 1.7
        : f?.anim
          ? f.wind
            ? 1.2
            : -0.89
          : -0.18 + walk * 0.35;
    get("Arm").position.copy(shoulder);
    get("Head").rotation.x = 0;
    get("Weapon").rotation.z = f?.anim && !f.wind ? -0.7 : -0.42;
    get("Alt").rotation.z = a === "golf" && !charging ? -0.7 : -0.25;
    get("Weapon").visible = !alt;
    get("Alt").visible = !!alt;
    get("Back").rotation.z = -0.5 - walk;
    get("L").rotation.x = walk;
    get("R").rotation.x = -walk;
    get("Head").rotation.y = 0.06 * Math.sin(clock * 3);
    if (f?.anim && a === "hit") {
      animateLight(obj, get, shoulder, f, dir);
    } else if (f?.anim && !f.flip) {
      const progress = f.wind ? 0 : 1 - f.anim / 10;
      const drinking = f.big && (a === "down" || a === "beer");
      if (a === "special" || a === "rise")
        obj.rotation.y += dir * progress * 2 * Math.PI;
      if (a === "dash") obj.rotation.z = -dir * (f.big ? 0.48 : 0.76);
      if (a === "upper" || a === "rise")
        get("Arm").rotation.z = 1.65 - progress * 0.54;
      if (drinking && f.wind) {
        get("Arm").rotation.z = 2.3;
        get("Alt").rotation.z = -1.05;
        get("Head").rotation.x = -0.4;
      } else get("Head").rotation.x = 0;
      if (a === "heavy" || a === "beer" || a === "golf")
        obj.rotation.z =
          dir * (f.wind ? 0.32 : -0.47 * Math.sin(progress * Math.PI));
    } else get("Head").rotation.x = 0;
    obj.visible =
      f?.lives !== 0 && !(f?.ghost && Math.floor(clock * 10) % 6 !== 0);
  };
}
let models = await Promise.all(["bobban", "phille"].map(model));
start.disabled = false;
start.textContent = "Starta duell  ›";
function draw() {
  c.clearRect(0, 0, 1600, 900);
  if (state === "menu") {
    for (let i = 0; i < 2; i++) {
      let x = i ? 1184 : 416;
      oval(c, x, 574, 174, 13, "#130d27aa");
      models[i](x, 562, i === +big ? 120 : 112, i ? -1 : 1);
    }
  } else {
    let [a, b] = game.fighters;
    let zoom = Math.min(
      1.65,
      1330 / (Math.abs(a.x - b.x) + 375),
      630 / (Math.abs(a.y - b.y) + 245),
    );
    let midX = (a.x + b.x) / 2,
      midY = (a.y + b.y) / 2;
    let X = (x: number) => 800 + (x - midX) * zoom,
      Y = (y: number) => 533 - (y - midY) * zoom;
    c.save();
    c.translate(X(0), Y(0));
    c.scale(zoom, zoom);
    floors.forEach(([x, w, y], i) => platform(c, x, -y, w, !i));
    let [dx, dy, item] = game.drop;
    if (game.drop.length) {
      oval(c, dx, -dy, 20, 20, "#ffcb36");
      text(c, "✦", dx, -dy + 10, 29);
      text(c, items[item], dx, -dy - 28, 16);
    }
    for (let s of game.shots) oval(c, s.x, -s.y, 20, 20, "#f57832");
    c.restore();
    game.fighters.forEach((f, i) => {
      let x = X(f.x),
        y = Y(f.y),
        size = f.giant ? 2 : 1,
        clr = i ? "#ff785f" : "#52e0ff";
      models[+f.big](x, y, zoom * 32 * size, f.dir, f);
      if (!f.lives) return;
      if (f.blocking || f.inv) {
        oval(c, x, y - 46 * zoom, 55 * zoom, 56 * zoom, "#6adaff33");
        c.strokeStyle = clr;
        c.lineWidth = 3;
        c.stroke();
      }
      if (f.action !== "hit" || f.charge)
        spell(f, x, y, zoom * size, game.tick);
      if (f.action === "hit" && (f.anim || f.lightWindow)) {
        const total = lightMoves(f.big).length;
        for (let j = 0; j < total; j++)
          rect(
            c,
            x + (j - total / 2) * 17,
            y + 8,
            14,
            5,
            j <= f.lightIndex ? clr : "#21162e",
            2,
          );
      }
      if (f.stun) {
        const top = y - zoom * 96 * size;
        const width = 64 * zoom;
        rect(c, x - width / 2 - 2, top - 2, width + 4, 10, "#21112c", 4);
        rect(
          c,
          x - width / 2,
          top,
          (width * f.stun) / f.stunLength,
          6,
          "#ffcc39",
          3,
        );
        for (let j = 0; j < 3; j++) {
          const angle = game.tick * 0.19 + (j * 2 * Math.PI) / 3;
          text(
            c,
            "★",
            x + Math.cos(angle) * zoom * 34,
            top + zoom * (16 + 5 * Math.sin(angle)),
            zoom * 15,
            "#ffdc45",
          );
        }
      }
      text(
        c,
        f.charge
          ? "GOLF " + Math.round((100 * f.charge) / 80) + "%"
          : i
            ? mode.selectedIndex === 4
              ? "P2"
              : "DATOR"
            : "P1",
        x,
        y - zoom * 101 * size,
        18,
        clr,
      );
      let h = i ? 902 : 208;
      rect(c, h, 20, 490, 103, "#18142df5", 14);
      rect(c, h, 20, 7, 103, clr, 4);
      text(
        c,
        (f.big ? "PHILLE" : "BOBBAN") + "   " + f.lives + " ♥",
        h + 22,
        61,
        30,
        clr,
        "left",
      );
      text(c, Math.round(f.damage) + "%", h + 467, 74, 46, "#fff", "right");
      rect(c, h + 23, 82, 298, 15, "#403854", 6);
      rect(c, h + 23, 82, 2.98 * f.meter, 15, "#ffcb37", 6);
      rect(c, h + 23, 104, 2.98 * f.guard, 5, "#77caff", 2);
      text(
        c,
        f.meter >= 100 ? "Q • REDO" : Math.floor(f.meter) + "%",
        h + 466,
        108,
        20,
        "#ffdb68",
        "right",
      );
      if (f.barrel) text(c, "I • Kasta tunna", h + 130, 155, 22);
    });
    bursts.draw(X, Y, zoom);
    for (let l of labels)
      text(c, l.t, X(l.x), Y(l.y) - 45 + l.ttl, 30, "#ffdc62");
    text(c, "VS", 800, 88, 42, "#ffdc62");
    text(
      c,
      mode.selectedIndex === 4
        ? "P2 · Handkontroll"
        : "J Slå   •   K Special   •   L Tung   •   Q Ultimat   •   Esc Paus",
      800,
      871,
      21,
    );
  }
  renderer.render(scene, camera);
}
function loop(ms: number) {
  clock = ms / 1000;
  acc += Math.min(0.08, clock - last);
  last = clock;
  let p = pad(0);
  if (!dialog.open) {
    if (state === "menu") {
      if (
        (p.has("left") && !prevPad.has("left")) ||
        (p.has("right") && !prevPad.has("right"))
      )
        choose(!big);
      if (p.has("jump") && !prevPad.has("jump")) play();
    }
    if (p.has("pause") && !prevPad.has("pause")) {
      if (state === "play") pause();
      else resume();
    }
  }
  prevPad = p;
  while (acc >= 1 / 60) {
    acc -= 1 / 60;
    if (state === "play") {
      if (jumpPresses) {
        keys.add("jumpPress");
        jumpPresses--;
      }
      if (lightPresses) {
        keys.add("hitPress");
        lightPresses--;
      }
      game.step(
        mode.selectedIndex === 4 ? keys : new Set([...keys, ...p]),
        mode.selectedIndex === 4 ? p : undefined,
      );
      keys.delete("jumpPress");
      keys.delete("hitPress");
      labels = labels.filter((l) => --l.ttl > 0);
      bursts.tick();
      if (
        game.fighters.some((f) => !f.lives) &&
        !bursts.list.some((b) => b.kind === "Utslagen!" && b.age < 44)
      )
        pause(true);
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
