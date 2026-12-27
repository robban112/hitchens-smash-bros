import { training } from "./training";
import { rigPose } from "./poses";
import {
  capturePortraits,
  portrait,
  names,
  showStats,
  showAbilities,
} from "./roster";
let portraitsReady = false;
import { lobby } from "./lobby";
import { Duel } from "./duel";

import { cue, startSound, stopSound, resumeSound, pauseSound } from "./audio";
import { Bursts, spell, spiritField } from "./effects";
import "./style.css";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { arc, Game, defaultOpponent, fighter, type Fighter } from "./game";
import { drawDrop, drawBarrel, icons, showGuide } from "./pickups";
import { animateLight, animateSpring } from "./weapon";
import { drawFarm } from "./farm";
import { ctx, arena, fx as c, rect, text, oval, platform } from "./arena";
const el = (s: string) => document.getElementById(s)!;
const dialog = document.querySelector("dialog")!;
showGuide(el("items"));
el("guide").onclick = () => {
  const guide = el("items");
  guide.hidden = !guide.hidden;
  el("controls").hidden = !guide.hidden;
  el("guide").textContent = guide.hidden ? "Föremål" : "Kontroller";
  el("helpTitle").textContent = guide.hidden ? "Kontroller" : "Föremål";
};
const menu = el("menu"),
  overlay = el("overlay"),
  start = el("start") as HTMLButtonElement,
  mode = el("mode") as HTMLSelectElement,
  stocks = el("stocks") as HTMLSelectElement;
for (let n = 1; n <= 9; n++) stocks.add(new Option(String(n), String(n)));
stocks.value = "3";
const opponent = el("opponent") as HTMLSelectElement;
names.forEach((name, i) => opponent.add(new Option(name, String(i))));
document.querySelector("tbody")!.innerHTML = [
  "Rörelse|W A S D|Vänster spak",
  "Kort / högt hopp|Tryck / håll W|Tryck / håll A / ✕",
  "Lätt attack / luftattack|Riktning + J|Spak + X / □",
  "Special|K|B / ○",
  "Tung attack|L|Y / △",
  "Sköld (3 block)|Skift|LT / L2",
  "Undvik|Mellanslag|RT / R2",
  "Grepp|U|LB / L1",
  "Kasta tunna|I|RB / R1",
  "Ultimat|Q|LT + RT / L2 + R2",
]
  .map((row) => "<tr><td>" + row.split("|").join("</td><td>") + "</td></tr>")
  .join("");
let chosen = 0,
  game = new Game(),
  state = "menu",
  last = 0,
  acc = 0,
  clock = 0,
  keys = new Set<string>(),
  prevPad = new Set<string>();
let labels: { x: number; y: number; t: string; ttl: number }[] = [];
const heroes = Array.from(
  document.querySelectorAll<HTMLButtonElement>(".hero"),
);
let editingOpponent = false;
const enemy = () =>
  opponent.value === "" ? defaultOpponent(chosen) : +opponent.value;
const selection = () => (editingOpponent ? enemy() : chosen);
function refreshLocal() {
  const target = enemy();
  const role =
    mode.selectedIndex === 4
      ? "Spelare 2"
      : mode.selectedIndex === 5
        ? "Träningsdocka"
        : "Dator";
  const people = el("localPlayers");
  people.replaceChildren();
  for (const [i, id] of [chosen, target].entries()) {
    const card = el(i ? "localP2" : "localP1"),
      active = editingOpponent === !!i;
    card.setAttribute("aria-pressed", String(active));
    const parts = card.querySelectorAll("span");
    parts[1].textContent = i ? role : "Du";
    parts[2].textContent = names[id];
    parts[3].textContent = active ? "✓ Vald" : "Byt hjälte";
    if (portraitsReady) {
      card.querySelector("canvas")?.remove();
      card.prepend(portrait(id));
    }
    const line = document.createElement("div");
    line.className = "person " + (i ? "red" : "blue");
    line.innerHTML =
      "<span>P" +
      (i + 1) +
      " · " +
      parts[1].textContent +
      "</span><span>" +
      names[id] +
      "</span>";
    people.append(line);
  }
  opponent.options[0].text = "Auto · " + names[defaultOpponent(chosen)];
  start.textContent =
    mode.selectedIndex === 5 ? "Starta träning  ›" : "Starta duell  ›";
}
function editSlot(second: boolean) {
  editingOpponent = second;
  el("stage").classList.toggle("pickingOpponent", second);
  menu.querySelector("h1")!.textContent = second
    ? "Välj motståndare"
    : "Välj din hjälte";
  refreshSelection();
}
el("localP1").onclick = () => editSlot(false);
el("localP2").onclick = () => editSlot(true);
opponent.onchange = () => editSlot(false);
mode.onchange = () => refreshLocal();
function choose(v: number) {
  chosen = (v + heroes.length) % heroes.length;
  editSlot(false);
}
function refreshSelection() {
  const current = selection();
  refreshLocal();
  showStats("soloRatings", current);
  showAbilities(current);
  heroes.forEach((button, i) => {
    button.classList.toggle("on", i === current);
    button.setAttribute("aria-pressed", String(i === current));
  });
}
heroes.forEach((b, i) => {
  b.style.left = ((i + 0.5) * 100) / heroes.length + "%";
  b.onclick = () => selectHero(i);
});
choose(0);
const lobbyPanel = el("lobby");
function selectHero(v: number) {
  if (heroes[0].disabled) return;
  if (editingOpponent) {
    opponent.value = String((v + heroes.length) % heroes.length);
    refreshSelection();
    return;
  }
  choose(v);
  if (!lobbyPanel.hidden) online.sync();
}

const edges = new Set<string>();
let jumpPresses = 0,
  lightPresses = 0;
const bursts = new Bursts();
function event(f: Fighter, t: string) {
  if (
    t === "Skål!" ||
    t === "Utslagen!" ||
    t === "Dubbelhopp" ||
    t.startsWith("+")
  )
    bursts.add(f, t);
  if (!t.startsWith("+")) cue(f, t);
  if (t !== "Utslagen!" && t !== "Dubbelhopp")
    labels.push({ x: f.x, y: f.y + 124, t, ttl: 45 });
}
let duel: Duel | undefined;
training.bind(
  () => game,
  () => {
    labels = [];
    bursts.list = [];
    keys.clear();
    edges.clear();
    jumpPresses = lightPresses = 0;
  },
);
import { map, previewMaps, backdrop } from "./maps";
import { showResults } from "./results";
import { drawVolley } from "./effects";
import { comboMove, finishRoute } from "./game";
import { drawShip } from "./ship";
function play() {
  if (start.disabled) return;
  overlay.classList.remove("results");
  el("again").textContent = "Ny duell";
  el("voteStatus").textContent = "";
  startSound();
  game = new Game(chosen, +stocks.value, event, mode.selectedIndex);
  game.stage = map.value;
  if (opponent.value !== "")
    game.fighters[1] = fighter(+opponent.value, 1, +stocks.value);
  game.practice = mode.selectedIndex === 5 && !online.room;
  training.show(game.practice);
  if (game.practice) training.reset(game);
  else game.startCountdown();
  game.sound = cue;
  state = "play";
  el("online").hidden = true;
  el("again").hidden = false;
  el("back").textContent = "Välj hjälte";
  menu.hidden = overlay.hidden = true;
  el("help").textContent = "Ⅱ  Paus";
  labels = [];
  bursts.list = [];
  jumpPresses = 0;
  lightPresses = 0;
  keys.clear();
  edges.clear();
  (document.activeElement as HTMLElement)?.blur();
}
function pause(over = false) {
  if (state !== "play") return;
  if (duel && !over) {
    if (overlay.hidden) {
      overlay.hidden = false;
      el("message").textContent = "Matchen fortsätter";
      el("resume").hidden = false;
      keys.clear();
      edges.clear();
    } else overlay.hidden = true;
    return;
  }
  state = over ? "over" : "paused";
  jumpPresses = lightPresses = 0;
  keys.clear();
  edges.clear();
  overlay.hidden = false;
  el("resume").hidden = over;
  el("message").textContent = over
    ? game.fighters.every((f) => !f.lives)
      ? "Oavgjort!"
      : game.fighters.length === 3
        ? "P" +
          (game.fighters.findIndex((f) => f.lives) + 1) +
          " · " +
          names[game.fighters.find((f) => f.lives)!.hero] +
          " vinner!"
        : game.fighters.length > 2
          ? (game.fighters.find((f) => f.lives)!.team ? "Rött" : "Blått") +
            " lag vinner!"
          : names[game.fighters.find((f) => f.lives)!.hero] + " vinner!"
    : "Paus";
  if (over) {
    overlay.classList.add("results");
    el("again").hidden = false;
    el("again").textContent = "Revansch";
    el("back").textContent = "Välj ny hjälte";
    showResults(game, online.room?.local, mode.selectedIndex === 4);
  }
  pauseSound(over);
}
function resume() {
  if (duel && state === "play") {
    overlay.hidden = true;
    return;
  }
  if (state === "paused") {
    resumeSound();
    overlay.hidden = true;
    state = "play";
  }
}
el("help").onclick = () => {
  if (state === "play") pause();
  else dialog.showModal();
};
el("resume").onclick = resume;
start.onclick = play;
el("again").onclick = () => {
  if (duel) {
    if (state === "over") online.rematch();
    return;
  }
  play();
};
function home() {
  training.show(false);
  stopSound();
  duel = undefined;
  el("online").hidden = false;
  state = "menu";
  menu.hidden = false;
  editSlot(false);
  overlay.hidden = true;
  el("help").textContent = "⌨  Kontroller";
}
el("back").onclick = () => {
  if (duel) {
    if (state === "over" || online.room?.host) online.back();
    else online.leave();
  } else home();
};
const bindings: Record<string, string> = {
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Space: "dodge",
  KeyJ: "hit",
  KeyK: "special",
  KeyL: "heavy",
  ShiftLeft: "shield",
  ShiftRight: "shield",
  KeyQ: "ult",
  KeyU: "grab",
  KeyI: "use",
};
window.onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (
    state === "menu" &&
    e.code === "Escape" &&
    (!lobbyPanel.hidden || !el("details").hidden)
  ) {
    if (!e.repeat) online.escape();
    return;
  }
  if (e.target instanceof HTMLInputElement) {
    if (e.code === "Enter" && e.target.id === "code") el("join").click();
    return;
  }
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
    if (["ArrowLeft", "ArrowRight"].includes(e.code))
      selectHero(selection() + (e.code === "ArrowLeft" ? -1 : 1));
    if (e.code === "Enter" && e.target === document.body) confirmMenu();
  }
  if (state === "play" && bindings[e.code]) {
    if (e.code === "KeyJ" && !e.repeat)
      lightPresses = Math.min(2, lightPresses + 1);
    if (e.code === "KeyW" && !e.repeat)
      jumpPresses = Math.min(2, jumpPresses + 1);
    if (!e.repeat) edges.add(bindings[e.code]);
    keys.add(bindings[e.code]);
    e.preventDefault();
  }
};
window.onkeyup = (e) => keys.delete(bindings[e.code]);
window.onblur = () => {
  keys.clear();
  edges.clear();
  if (!duel) pause();
};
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
previewMaps();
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
const roots: T.Object3D[] = [];
function model(name: string, original: T.Object3D, alternate: number) {
  const obj = original.clone(true);
  roots.push(obj);
  if (alternate)
    obj.traverse((node) => {
      if (
        node instanceof T.Mesh &&
        /^(1564db|30edff|df342c|ff7729|6631bc|dc67ff|202042|27e7ab|2653ac|087066|555077|ffd344|f34978|8eeaff|00ad90|143943|91ffe3)$/i.test(
          node.material.name,
        )
      ) {
        node.material = node.material.clone();
        node.material.color.offsetHSL((alternate * 0.36) % 1, 0, 0);
      }
    });
  scene.add(obj);
  let get = (id: string) => obj.getObjectByName(name + id)!;
  const shoulder = get("Arm").position.clone(),
    rig = rigPose(name, get);
  return (x: number, y: number, scale: number, dir: number, f?: Fighter) => {
    rig.reset();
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
    for (const id of ["L", "R"]) {
      get(id).rotation.z = 0;
      get(id).scale.y = 1;
    }
    get("L").rotation.x = walk;
    get("R").rotation.x = -walk;
    get("Head").rotation.y = 0.06 * Math.sin(clock * 3);
    if (f?.anim && a === "hit") {
      if (f.hero < 2) animateLight(obj, get, shoulder, f, dir);
    } else if (
      f?.anim &&
      !f.flip &&
      !arc(f) &&
      !["heavy", "pounce", "dive"].includes(f.action)
    ) {
      const progress = f.wind ? 0 : 1 - f.anim / 10;
      const drinking = f.big && (a === "down" || a === "beer");
      if ((a === "special" || a === "rise") && f.hero < 2)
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
    if (name === "owl" && !f?.anim) {
      get("Arm").rotation.z = 0.72 * Math.sin(clock * 12);
      get("Back").rotation.z = -get("Arm").rotation.z;
    }
    rig.pose(f, clock, walk);
    if (f) animateSpring(obj, get, f);
    if (f?.anim && f.aimed && f.finishPitch && !finishRoute(f.action)) {
      const move = comboMove(f.action);
      if (move) {
        const mix = Math.min(1, (move.duration - f.anim + 1) / 4, f.anim / 9);
        const pitch = dir * f.finishPitch * mix;
        const base = obj.rotation.z;
        const turn = move.travel ? pitch : pitch * 0.28;
        const pivot = scale * 1.14;
        obj.position.x += pivot * (Math.sin(base + turn) - Math.sin(base));
        obj.position.y += pivot * (Math.cos(base) - Math.cos(base + turn));
        obj.rotation.z += turn;
        if (!move.travel) get("Arm").rotation.z += f.finishPitch * mix * 0.72;
      }
    }
    if (f?.shiftFx)
      obj.scale.multiplyScalar(1 - 0.38 * Math.sin((f.shiftFx * Math.PI) / 12));
    obj.visible =
      !(f?.action === "car" && f.anim) &&
      f?.lives !== 0 &&
      !(f?.ghost && Math.floor(clock * 10) % 6 !== 0);
  };
}
const rigs = [
  "bobban",
  "phille",
  "bobbo",
  "thiccel",
  "hitchen",
  "ralle",
  "erik",
  "sebbe",
  "owl",
];
const originals = await Promise.all(
  rigs.map((n) => loader.loadAsync("/" + n + ".glb")),
);
const models = Array.from({ length: 6 }, (_, i) =>
  rigs.map((n, j) => model(n, originals[j].scene, i)),
);
function confirmMenu() {
  if (!el("details").hidden) return;
  if (lobbyPanel.hidden) play();
  else if (online.room) el("ready").click();
  else el("create").click();
}
const online = lobby(
  {
    resetSlot() {
      editSlot(false);
    },
    get selectedIndex() {
      return chosen;
    },
    set selectedIndex(n: number) {
      choose(n);
    },
    set disabled(value: boolean) {
      heroes.forEach((b) => (b.disabled = value));
    },
  },
  (seats, lives) => {
    play();
    training.show(false);
    game = new Game(seats[0].hero, lives, event, 1);
    game.stage = map.value;
    game.setup(seats);
    game.startCountdown();
    duel = new Duel(game, online.room!, event);
    el("help").textContent = "Meny";
    el("again").hidden = true;
    el("back").textContent = online.room?.host
      ? "Avbryt till rummet"
      : "Lämna rum";
  },
  home,
  (m, i) => duel?.receive(m, i),
  () => game.over,
);
start.disabled = false;
start.textContent = "Starta duell  ›";
const announcement = el("countdown");
const scenery = ctx("scenery");
function draw() {
  const call = state === "play" ? game.announcement : "";
  if (announcement.textContent !== call) {
    announcement.textContent = call;
    announcement.hidden = !call;
    announcement.classList.toggle("go", call === "GO!");
    if (call)
      announcement.animate(
        [
          { transform: "scale(1.35)", opacity: 0.82 },
          { transform: "scale(.96)", opacity: 1 },
          { transform: "scale(1)" },
        ],
        { duration: 215 },
      );
  }
  scenery.clearRect(0, 0, 1600, 900);
  for (const root of roots) root.visible = false;
  c.clearRect(0, 0, 1600, 900);
  backdrop(state === "menu" ? map.value : game.stage, state === "menu");
  if (state === "menu") {
    const compact = portraitsReady;
    for (let i = 0; i < heroes.length; i++) {
      let x =
        ((i + 0.5) * 1600) / heroes.length + (i === 1 ? 22 : i === 2 ? -7 : 0);
      const scale = compact ? 0.76 : 1,
        base = compact ? 483 : 540;
      x *= scale;
      oval(c, x, base + 11, 87 * scale, 8, "#130d27aa");
      models[0][i](
        x,
        base,
        scale * (i === selection() ? 61 : 55),
        i % 2 ? -1 : 1,
      );
    }
  } else {
    const live = game.fighters.filter((f) => f.lives && !f.respawn),
      a = live[0] ?? game.fighters[0],
      free = game.fighters.length === 3,
      team = game.fighters.length > 2;
    const focus = live.length ? live : game.fighters;
    const xs = focus.map((f) => f.x),
      ys = focus.map((f) => f.y);
    const floors = game.platforms;
    const inner = floors[0][1] / 2 - 100;
    // Keep pickups clear of the health panels even on the highest platforms.
    const [itemX = a.x, itemY = a.y] = game.drop;
    const left = Math.min(...xs, inner, itemX),
      right = Math.max(...xs, -inner, itemX);
    const bottom = Math.min(
        ...ys,
        itemY,
        game.stage !== "arena" ? 0 : Infinity,
      ),
      top = Math.max(
        ...ys,
        game.stage === "ship" ? 370 : game.stage === "farm" ? 325 : 0,
        itemY,
      );
    let zoom = Math.min(
      1.65,
      1330 / (right - left + 375),
      630 / (top - bottom + 245),
    );
    let midX = (left + right) / 2,
      midY = (top + bottom) / 2;
    const shake = Math.max(0, ...live.map((f) => f.impact)) * 1.6;
    let X = (x: number) =>
        800 + shake * Math.sin(clock * 149) + (x - midX) * zoom,
      Y = (y: number) =>
        533 + shake * Math.cos(clock * 112) - (y - midY) * zoom;
    scenery.save();
    scenery.translate(X(0), Y(0));
    scenery.scale(zoom, zoom);
    if (game.stage === "ship")
      drawShip(scenery, floors, Math.max(0, game.tick));
    else if (game.stage === "farm")
      drawFarm(scenery, floors, Math.max(0, game.tick));
    else floors.forEach(([x, w, y], i) => platform(scenery, x, -y, w, !i));
    scenery.restore();
    for (const f of live)
      if (f.hero === 7) spiritField(f, X, Y, zoom, game.tick);
    const [dx, dy, item] = game.drop;
    if (game.drop.length) drawDrop(c, item, X(dx), Y(dy), zoom, game.tick);
    for (const f of game.fighters)
      if (f.hasRune || f.gravity) {
        c.save();
        c.translate(X(f.runeX), Y(f.runeY));
        c.scale(zoom, zoom * 0.38);
        c.rotate(clock * 3);
        if (f.gravity) {
          c.strokeStyle = "#c681ff";
          c.lineWidth = 7;
          for (let j = 0; j < 4; j++) {
            c.beginPath();
            c.arc(0, 0, (j * 45 + game.tick * 4) % 180, 0, Math.PI * 1.7);
            c.stroke();
          }
        }
        c.strokeStyle = "#ed91ff";
        c.lineWidth = 6;
        c.beginPath();
        c.arc(0, 0, 60, 0, Math.PI * 2);
        c.stroke();
        c.strokeRect(-42, -42, 84, 84);
        c.restore();
      }
    for (const s of game.shots)
      if (s.kind) {
        const px = X(s.x),
          py = Y(s.y),
          bolt = s.kind === "bolt";
        c.save();
        c.translate(px, py);
        if (s.kind === "volley") {
          c.scale(zoom, zoom);
          c.rotate(-Math.atan2(s.vy ?? 0, s.d * 15));
          drawVolley(s.style ?? 0, game.tick);
          c.restore();
          continue;
        }
        c.scale(zoom * s.d, zoom);
        if (s.kind === "knife") {
          c.fillStyle = "#aaeeff";
          c.beginPath();
          c.moveTo(22, 0);
          c.lineTo(-10, -5);
          c.lineTo(-10, 5);
          c.fill();
          c.fillStyle = "#ffd438";
          c.fillRect(-14, -7, 4, 14);
          c.restore();
          continue;
        }
        if (s.kind === "bottle") {
          c.rotate(game.tick * 0.24);
          c.fillStyle = "#38ffac";
          c.fillRect(-9, -16, 18, 30);
          c.fillRect(-4, -26, 8, 12);
          c.fillStyle = "#ff6281";
          c.fillRect(-9, -7, 18, 11);
          c.restore();
          continue;
        }
        c.shadowColor = bolt ? "#c451ff" : "#26ffb3";
        c.shadowBlur = 15;
        for (let j = 5; j >= 0; j--)
          oval(
            c,
            -j * 9,
            Math.sin(j + game.tick * 0.25) * 4,
            bolt ? 18 - j * 2 : 22 - j * 2,
            bolt ? 17 - j * 2 : 7 - j,
            j ? c.shadowColor : "#fff",
          );
        c.restore();
      } else drawBarrel(c, X(s.x), Y(s.y), zoom, game.tick, s.d);
    game.fighters.forEach((f, i) => {
      f = duel?.visual(i, f) ?? f;
      let x = X(f.x),
        y = Y(f.y),
        size = f.giant ? 2 : 1,
        clr = free && i === 2 ? "#ffda59" : f.team ? "#ff785f" : "#52e0ff";
      const mine = online.room?.local === i,
        tag = free
          ? "P" + (i + 1)
          : (f.team ? "R" : "B") + (Math.floor(i / 2) + 1);
      const returning =
        f.lives && f.respawn
          ? "Tillbaka om " + Math.ceil(f.respawn / 60) + " s"
          : "";
      if (team) {
        const width = game.fighters.length === 6 ? 212 : 302,
          h = free
            ? 800 + (i - 1) * (width + 12) - width / 2
            : 800 +
              (f.team ? 1 : -1) * (30 + (Math.floor(i / 2) + 0.5) * width) -
              width / 2;
        rect(c, h + 3, 16, width - 6, 99, "#18142df5", 10);
        rect(c, h + 3, 16, width - 6, 5, clr, 2);
        text(
          c,
          tag +
            " " +
            names[f.hero] +
            (mine ? " • DU" : game.seats[i].cpu ? " • CPU" : ""),
          h + width / 2,
          43,
          19,
          clr,
        );
        text(
          c,
          returning ||
            (f.lives ? f.lives + " ♥    " + Math.round(f.damage) + "%" : "UTE"),
          h + width / 2,
          74,
          returning ? 21 : 26,
          f.lives ? "white" : "#958ba1",
        );
        rect(c, h + 16, 85, width - 32, 10, "#403854", 4);
        if (f.lives) {
          rect(c, h + 16, 85, ((width - 32) * f.meter) / 100, 10, "#ffcf45", 4);
          shieldBar(f, h + 16, 101, width - 32, clr);
          if (f.barrel) c.drawImage(icons[7], h + width - 45, 49, 32, 32);
          if (mine && f.hero === 3)
            text(
              c,
              (f.owl ? "Uggla" : "Panter") +
                " • " +
                (f.morph ? (f.morph / 60).toFixed(1) : "S + K"),
              h + width / 2,
              136,
              18,
              clr,
            );
        }
      }
      if (!f.lives) return;
      if (!returning) {
        const variant = game.fighters
          .slice(0, i)
          .filter((o) => o.hero === f.hero).length;
        models[variant][f.owl ? heroes.length : f.hero](
          x,
          y,
          zoom * 32 * size,
          f.dir,
          f,
        );
        if (game.practice) training.draw(f, x, y, zoom * size);
        if (f.impact && f.stun) {
          oval(c, x, y - 46 * zoom, 54 * zoom, 54 * zoom, "#fffbb0aa");
        }
        if (f.blocking || f.inv) {
          oval(c, x, y - 46 * zoom, 55 * zoom, 56 * zoom, "#6adaff33");
          c.strokeStyle = clr;
          c.lineWidth = 3;
          c.stroke();
        }
        if (f.action !== "hit" || f.charge || f.hero >= 2)
          spell(f, x, y, zoom * size, game.tick);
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
            : duel
              ? team
                ? tag + (mine ? " • DU" : game.seats[i].cpu ? " • CPU" : "")
                : mine
                  ? "DU"
                  : "MOTST."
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
      }
      if (team) return;
      let h = i ? 902 : 208;
      rect(c, h, 20, 490, 103, "#18142df5", 14);
      rect(c, h, 20, 7, 103, clr, 4);
      text(
        c,
        names[f.hero].toUpperCase() + "   " + f.lives + " ♥",
        h + 22,
        61,
        30,
        clr,
        "left",
      );
      text(
        c,
        returning || Math.round(f.damage) + "%",
        h + 467,
        returning ? 61 : 74,
        returning ? 21 : 46,
        returning ? "#ffdb68" : "#fff",
        "right",
      );
      rect(c, h + 23, 82, 298, 15, "#403854", 6);
      rect(c, h + 23, 82, 2.98 * f.meter, 15, "#ffcb37", 6);
      shieldBar(f, h + 23, 104, 298, "#77caff");
      text(
        c,
        f.meter >= 100 ? "Q • REDO" : Math.floor(f.meter) + "%",
        h + 466,
        108,
        20,
        "#ffdb68",
        "right",
      );
      if (f.hero === 3)
        text(
          c,
          (f.owl ? "Uggla" : "Panter") +
            "  •  S + K  " +
            (f.morph ? (f.morph / 60).toFixed(1) + " s" : "Redo"),
          h + 335,
          150,
          20,
          "#6affcc",
        );
      if (f.barrel) {
        c.drawImage(icons[7], h + 18, 125, 42, 42);
        text(c, "I • Kasta tunna", h + 150, 155, 22);
      }
    });
    bursts.draw(X, Y, zoom);
    for (let l of labels)
      text(c, l.t, X(l.x), Y(l.y) - 45 + l.ttl, 30, "#ffdc62");
    if (!free) text(c, "VS", 800, 88, team ? 27 : 42, "#ffdc62");
    text(
      c,
      duel
        ? online.seconds
          ? "Datorn tar över • " + online.seconds + " s kvar"
          : "ONLINE   •   " +
            (free
              ? "Alla mot alla • Du är P" + (online.room!.local + 1)
              : team
                ? online.room!.local % 2
                  ? "Rött lag"
                  : "Blått lag"
                : online.room?.host
                  ? "Du är P1"
                  : "Du är P2") +
            (duel.ping ? "   •   " + duel.ping + " ms" : "") +
            "   •   Esc Meny"
        : game.practice
          ? ""
          : mode.selectedIndex === 4
            ? "P2 · Handkontroll"
            : "J Slå   •   K Special   •   L Tung   •   Q Ultimat   •   Esc Paus",
      800,
      871,
      21,
    );
  }
  renderer.render(scene, camera);
  if (state === "menu" && !portraitsReady) {
    capturePortraits(renderer.domElement);
    portraitsReady = true;
    refreshLocal();
  }
}
function shieldBar(
  f: Fighter,
  x: number,
  y: number,
  width: number,
  color: string,
) {
  if (f.shieldCooldown) {
    rect(c, x, y, width - 46, 5, "#483349", 2);
    rect(c, x, y, (width - 46) * (1 - f.shieldCooldown / 300), 5, "#ff9465", 2);
    text(
      c,
      (Math.ceil(f.shieldCooldown / 6) / 10).toFixed(1).replace(".", ",") +
        " s",
      x + width,
      y + 7,
      15,
      "#ffbe95",
      "right",
    );
  } else {
    const w = (width - 10) / 3;
    for (let i = 0; i < 3; i++)
      rect(c, x + i * (w + 5), y, w, 5, i < f.blocks ? color : "#403854", 2);
  }
}
function loop(ms: number) {
  const now = ms / 1000;
  acc += Math.min(0.08, now - last);
  last = now;
  clock = game.practice && state !== "menu" ? game.tick / 60 : now;
  let p = pad(0);
  if (!document.querySelector("dialog[open]")) {
    if (state === "menu") {
      if (
        (p.has("left") && !prevPad.has("left")) ||
        (p.has("right") && !prevPad.has("right"))
      )
        selectHero(selection() + (p.has("left") ? -1 : 1));
      if (p.has("jump") && !prevPad.has("jump")) confirmMenu();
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
      if (game.practice && !training.advance()) continue;
      if (jumpPresses) {
        keys.add("wPress");
        jumpPresses--;
      }
      if (lightPresses) {
        keys.add("hitPress");
        lightPresses--;
      }
      const frameKeys = new Set([...keys, ...edges]);
      if (frameKeys.has("up")) frameKeys.add("wHeld");
      if (frameKeys.has("down")) frameKeys.add("descend");
      edges.clear();
      if (duel)
        duel.step(overlay.hidden ? new Set([...frameKeys, ...p]) : new Set());
      else if (game.practice)
        training.step(game, new Set([...frameKeys, ...p]));
      else
        game.step(
          mode.selectedIndex === 4 ? frameKeys : new Set([...frameKeys, ...p]),
          mode.selectedIndex === 4 ? p : undefined,
        );
      keys.delete("wPress");
      keys.delete("hitPress");
      labels = labels.filter((l) => --l.ttl > 0);
      bursts.tick();
      if (
        game.over &&
        !bursts.list.some((b) => b.kind === "Utslagen!" && b.age < 44)
      ) {
        pause(true);
      }
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
