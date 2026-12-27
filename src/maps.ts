import { arena, bg, platform } from "./arena";
import { floors, farmFloors, shipFloors, type StageId } from "./game";
import { drawFarm } from "./farm";
import { drawShip } from "./ship";

const group = document.querySelector<HTMLFieldSetElement>("#map")!;
const buttons = group.querySelectorAll("button");
let selected: StageId = "arena";
export const map = {
  get value() {
    return selected;
  },
  set value(id: StageId) {
    selected = id;
    for (const button of buttons)
      button.setAttribute("aria-pressed", String(button.dataset.map === id));
  },
  set disabled(value: boolean) {
    group.disabled = value;
  },
  onchange: () => {},
};
for (const button of buttons)
  button.onclick = () => {
    const id = button.dataset.map as StageId;
    if (id === selected) return;
    map.value = id;
    map.onchange();
  };

const scenery = { farm: new Image(), ship: new Image() };
let painted: StageId = "arena";
export function backdrop(id: StageId, menu: boolean) {
  if (id !== painted) {
    if (id === "arena") arena();
    else if (scenery[id].naturalWidth)
      bg.drawImage(scenery[id], 0, 0, 1600, 900);
    else return;
    painted = id;
  }
  bg.canvas.style.filter = menu && id !== "arena" ? "brightness(.68)" : "";
}
export function previewMaps() {
  function paint(id: StageId) {
    const ctx = group
      .querySelector<HTMLCanvasElement>("[data-map=" + id + "] canvas")!
      .getContext("2d")!;
    ctx.drawImage(id === "arena" ? bg.canvas : scenery[id], 0, 0, 360, 200);
    ctx.save();
    ctx.translate(180, 154);
    ctx.scale(0.254, 0.254);
    if (id === "ship") drawShip(ctx, shipFloors(53), 53);
    else if (id === "farm") drawFarm(ctx, farmFloors(72), 72);
    else floors.forEach(([x, w, y], i) => platform(ctx, x, -y, w, !i));
    ctx.restore();
  }
  paint("arena");
  for (const id of ["ship", "farm"] as const) {
    scenery[id].onload = () => paint(id);
    scenery[id].src = id === "ship" ? "/stormskutan.jpg" : "/solkvarnen.jpg";
  }
}
