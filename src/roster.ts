const champions = [
  {
    name: "Bobban",
    role: "Skurk",
    style: "Lönnmördare · Gör 20 % mer skada bakifrån.",
    moves: [
      [
        "J × 4",
        "Dolkserie",
        "Hugg, omvänt hugg, stöt och en snurr som slungar iväg fienden.",
      ],
      ["L", "Krysshugg", "Dra bak båda dolkarna och skär ett kryss."],
      ["K", "Virveldans", "Snurra med dolkarna och träffa på båda sidor."],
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
    style: "Ölmage · Ju mer skada du tar, desto mindre knuffas du.",
    moves: [
      ["J × 3", "Yxserie", "Svep, slå tillbaka och stöt med skaftet."],
      ["L", "Jordskalv", "Höj yxan med båda händerna och krossa marken."],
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
  {
    name: "Bobbo",
    role: "Magiker",
    style: "Arkan resonans · Var tredje magiska träff gör 50 % mer skada.",
    moves: [
      ["J × 3", "Pulser", "En handpuls, en stavblixt och en växande våg."],
      ["L", "Stjärnhammare", "Kalla ner en hammare av magi framför dig."],
      ["K", "Arkan blixt", "Skjut ett klot av arkan energi rakt fram."],
      ["A/D + K", "Blinkning", "Teleportera dig ett kort steg och slå till."],
      ["W + K", "Stjärnsprång", "Stig uppåt med en virvel av magi."],
      ["S + K", "Arkan barriär", "Bli osårbar i en halv sekund."],
      [
        "Q",
        "Brb vänta",
        "Frys tiden kort och slunga bort fiender med en nova.",
      ],
    ],
  },
  {
    name: "Thiccel",
    role: "Hamnskiftare",
    style: "Rovdjursinstinkt · Gör 30 % mer skada när du faller ovanifrån.",
    moves: [
      [
        "J × 3",
        "Jaktserie",
        "Riv två gånger och bit, eller slå med vingar och klor.",
      ],
      [
        "L",
        "Käftsmäll / Vindstöt",
        "Bit hårt på nära håll eller blås bort fienden på avstånd.",
      ],
      [
        "K",
        "Rivstorm / Fjäder",
        "Riv runt dig som panter eller skjut en fjäder som uggla.",
      ],
      [
        "A/D + K",
        "Jakt / Störtdykning",
        "Hoppa i en båge som panter eller dyk som uggla.",
      ],
      ["W + K", "Vildsprång", "Hoppa uppåt och slå undan fienden."],
      [
        "S + K",
        "Byt form",
        "Byt var 1,5 sekund. Håll hopp som uggla för att glida.",
      ],
      ["Q", "Månförmörkelse", "Utlös en kraftig stötvåg runt dig."],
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
    btn.className = "champion " + ["blue", "red", "violet", "green"][i];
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
    c.drawImage(
      source,
      230 + i * 380 - 190 + (i === 1 ? 12 : 0),
      188,
      380,
      380,
      0,
      0,
      440,
      440,
    );
  });
}
