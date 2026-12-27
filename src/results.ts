import type { Game } from "./game";
import { names, portrait } from "./roster";

const percent = (value: number) =>
  value.toLocaleString("sv-SE", { maximumFractionDigits: 1 }) + " %";
export function showResults(
  game: Game,
  local: number | undefined,
  twoPlayers: boolean,
) {
  const board = document.getElementById("scoreboard")!;
  const seconds = Math.max(0, Math.floor(game.tick / 60));
  const stage = document.querySelector(
    '[data-map="' + game.stage + '"] span',
  )!.textContent;
  document.getElementById("resultMeta")!.textContent =
    stage +
    "  ·  " +
    Math.floor(seconds / 60) +
    ":" +
    String(seconds % 60).padStart(2, "0");
  const high = Math.max(...game.fighters.map((f) => f.stats.dealt));
  board.innerHTML =
    '<div class="scoreRow scoreHead"><span>Hjälte</span><span>Utdelad skada</span><span>Träffar</span><span>Hårdast slag</span><span>Pareringar</span><span>Föremål</span></div>';
  game.fighters.forEach((f, i) => {
    const row = document.createElement("div");
    row.className = "scoreRow";
    const team = game.fighters.length > 3;
    const tag = team
      ? (f.team ? "R" : "B") + (Math.floor(i / 2) + 1)
      : "P" + (i + 1);
    const cpu = game.seats[i]?.cpu ?? (i === 1 && !twoPlayers);
    const who = cpu
      ? "Dator"
      : local === i
        ? "Du"
        : !twoPlayers && local === undefined
          ? "Du"
          : "";
    const color = ["#56deff", "#ff816f", "#ffd156"][f.team];
    row.style.setProperty("--player", color);
    const { dealt, hits, biggest, parries, pickups } = f.stats;
    row.innerHTML = `<div class="scoreName"><div><strong>${names[f.hero]}</strong><small>${tag}${who ? " · " + who : ""}</small></div></div>
 <div class="damageTotal"><strong>${percent(dealt)}</strong><div><i style="width:${high ? (100 * dealt) / high : 0}%"></i></div></div>
 <span>${hits}</span><span>${percent(biggest)}</span><span>${parries}</span><span>${pickups}</span>`;
    row.firstElementChild!.prepend(portrait(f.hero));
    board.append(row);
  });
}
