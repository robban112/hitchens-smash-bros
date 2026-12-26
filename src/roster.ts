const champions = [
  {
    name: "Bobban",
    role: "Skurk",
    style: "Snabb och lätt. Håll dig nära och kedja ihop fyra dolkhugg.",
    moves: [
      [
        "J × 4",
        "Dolkserie",
        "Hugg, omvänt hugg, stöt och en snurr som slungar iväg fienden.",
      ],
      ["K", "Virveldans", "Snurra med dolken och träffa på båda sidor."],
      ["A/D + K", "Skuggrusning", "Kasta dig framåt och hugg i farten."],
      [
        "W + K",
        "Stigande klinga",
        "Skär uppåt och ta dig tillbaka till arenan.",
      ],
      ["S + K", "Rökridå", "Undvik skada en kort stund i ett rökmoln."],
      [
        "Q",
        "Golfslag",
        "Håll för att ladda. Släpp för att slå iväg motståndaren.",
      ],
    ],
  },
  {
    name: "Phille",
    role: "Krigare",
    style: "Tung och stark. Utnyttja yxans räckvidd och tajma dina slag.",
    moves: [
      [
        "J × 3",
        "Yxserie",
        "Svep, lyft och avsluta med ett tungt hugg ovanifrån.",
      ],
      ["K", "Yxvirvel", "Svinga yxan i en cirkel och träffa på båda sidor."],
      [
        "A/D + K",
        "Magtackling",
        "Rusa fram med magen först och knuffa bort fienden.",
      ],
      ["W + K", "Yxlyft", "Svinga dig uppåt för att nå en högre plattform."],
      [
        "S + K",
        "Ölpaus",
        "Ta en klunk och minska skadan med 9 procentenheter.",
      ],
      ["Q", "100%!!", "Drick ur stopet och slå fram en skumvåg längs marken."],
    ],
  },
];
export const names = champions.map((h) => h.name);
const portraits: HTMLCanvasElement[] = [];
export function roster(onSelect: () => void) {
  const grid = document.getElementById("roster")!;
  const detail = document.getElementById("details")!;
  let selected = 0;
  const cards = champions.map((h, i) => {
    const btn = document.createElement("button");
    btn.className = "champion " + (i ? "red" : "blue");
    btn.innerHTML =
      '<canvas width="440" height="440" aria-hidden="true"></canvas><span>' +
      h.name +
      "</span><small>" +
      h.role +
      "</small>";
    portraits.push(btn.querySelector("canvas")!);
    btn.onclick = () => {
      select(i);
      onSelect();
    };
    btn.onkeydown = (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next =
          cards[
            (i + (e.key === "ArrowRight" ? 1 : -1) + cards.length) %
              cards.length
          ];
        next.focus();
        next.click();
      }
    };
    grid.append(btn);
    return btn;
  });
  function select(i: number) {
    selected = i;
    cards.forEach((card, j) =>
      card.setAttribute("aria-pressed", String(i === j)),
    );
    const h = champions[i];
    detail.innerHTML =
      "<h3>" +
      h.name +
      "</h3><div>" +
      h.style +
      "</div>" +
      h.moves
        .map(
          ([key, title, desc]) =>
            '<div class="ability"><kbd>' +
            key +
            "</kbd><span><b>" +
            title +
            (key === "Q" ? " · Ultimat vid 100 %" : "") +
            "</b>" +
            desc +
            "</span></div>",
        )
        .join("");
  }
  select(0);
  return {
    get selectedIndex() {
      return selected;
    },
    set selectedIndex(n: number) {
      select(n);
    },
    set disabled(v: boolean) {
      cards.forEach((card) => (card.disabled = v));
    },
  };
}
// Copy only the 3D layer immediately after rendering the fighter previews.
export function capturePortraits(source: HTMLCanvasElement) {
  portraits.forEach((canvas, i) => {
    const c = canvas.getContext("2d")!;
    c.clearRect(0, 0, 440, 440);
    c.drawImage(source, (i ? 1134 : 416) - 225, 135, 450, 450, 0, 0, 440, 440);
  });
}
