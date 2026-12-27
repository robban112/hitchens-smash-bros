import { heroStats } from "./game";
export function showStats(id: string, index: number) {
  const stats = heroStats[index];
  const values = [
    ["Vikt", stats.weight, "Hög vikt minskar hur långt du slungas."],
    ["Hopp", stats.leap, "Högre hopp och dubbelhopp."],
    ["Fart", stats.mobility, "Hur snabbt du springer."],
    ["Styrka", stats.strength, "Hur långt du slungar motståndaren."],
    [
      "Attacktempo",
      stats.speed,
      "Högre tempo ger snabbare attacker och kortare återhämtning.",
    ],
  ] as const;
  const panel = document.getElementById(id)!;
  panel.innerHTML = values
    .map(
      ([label, value, description]) =>
        '<div title="' +
        description +
        '"><span>' +
        label +
        '</span><span class="score">' +
        value +
        '</span><meter aria-label="' +
        label +
        '" min="0" max="10" value="' +
        value +
        '"></meter></div>',
    )
    .join("");
}
const champions = [
  {
    name: "Bobban",
    role: "Skurk",
    style: "Lönnmördare · Gör 20 % mer skada bakifrån.",
    moves: [
      ["J × 4", "Dolkserie", "Låg stöt, uppåthugg, stöt och snurr."],
      [
        "J + K",
        "Dolkvolt",
        "Tryck samtidigt för att volta framåt med båda dolkarna.",
      ],
      [
        "J J ↗J",
        "Flygspark",
        "Sikta med WASD vid tredje J för en flygande dubbelspark.",
      ],
      ["L", "Krysshugg", "Dra bak båda dolkarna och skär ett kryss."],
      ["K", "Kastknivar", "Kasta tre knivar i en solfjäder."],
      [
        "A/D + K",
        "Skuggrusning",
        "Efter tre dolkträffar kan du hamna bakom fienden.",
      ],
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
        "Läk 9 % och få pansar. Tre öl förstärker nästa tunga slag.",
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
      ["L", "Stjärnhammare", "Krossa marken och splittra ditt klot."],
      [
        "K",
        "Arkan blixt",
        "Håll K för ett långsamt klot. S + J lägger en explosiv runa.",
      ],
      [
        "A/D + K",
        "Blinkning",
        "Blinka till ditt klot eller en kort sträcka framåt.",
      ],
      ["W + K", "Stjärnsprång", "Stig uppåt med en virvel av magi."],
      [
        "S + K",
        "Arkan barriär",
        "Spegla projektiler och bli osårbar en kort stund.",
      ],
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
        "Vrål / Fjäder",
        "Vråla bort fiender som panter eller skjut en fjäder som uggla.",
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
  {
    name: "Hitchen",
    role: "Paladin",
    style: "Skydda laget med skölden och bestraffa tunga angrepp.",
    moves: [
      ["J × 3", "Hammarserie", "Svep, stöt och slå ned med hammaren."],
      ["L", "Domslut", "Slå upp fienden med ett tungt hammarslag."],
      ["K", "Helig puls", "Träffa fiender runt dig med en ljusring."],
      ["A/D + K", "Sköldrusning", "Rusa fram med skölden först."],
      ["W + K", "Himmelsfärd", "Stig med hammaren höjd."],
      [
        "S + K",
        "Reflective damage",
        "Höj skölden och vänd en attack mot fienden.",
      ],
      ["Q", "Full gas", "Kör genom arenan i en stor svart bil."],
    ],
  },
  {
    name: "Ralle",
    role: "Bartender",
    style: "Håll avstånd med flaskor och byt snabbt position.",
    moves: [
      ["J × 3", "Barslagsmål", "Två snabba slag och ett långt flaskhugg."],
      ["L", "Sista beställningen", "Svep med flaskan över en lång sträcka."],
      ["K", "Flaskpost", "Kasta en flaska som spricker vid träff."],
      ["A/D + K", "Bardisk", "Glid snabbt framåt och tackla."],
      ["W + K", "Korkskruv", "Hoppa uppåt med en kaskad av bubblor."],
      [
        "S + K",
        "Husets special",
        "Drick och minska skadan med 12 procentenheter.",
      ],
      ["Q", "Sista rundan", "Låt flaskor regna över ett brett område."],
    ],
  },
  {
    name: "Erik",
    role: "Dödsriddare",
    style: "Dra in fiender och stjäl hälsa med runsvärdet.",
    moves: [
      ["J × 3", "Runserie", "Två svep och ett tungt avslut."],
      ["L", "Livstjuv", "Ett svärdshugg som läker 6 % vid träff."],
      ["K", "Dödsgrepp", "Dra en fiende framför dig närmare."],
      ["A/D + K", "Skuggskär", "Skär framåt med runsvärdet."],
      ["W + K", "Gravsprång", "Skjut dig uppåt ur en grav av is."],
      ["S + K", "Benpansar", "Stå emot lättare träffar en kort stund."],
      ["Q", "AH", "Res isspikar runt dig och stjäl liv."],
    ],
  },
  {
    name: "Sebbe",
    role: "Schaman",
    style: "Stormens väktare · Ditt totem upprepar blixtar och åskstormar.",
    moves: [
      ["J × 3", "Andestav", "Stöt, lyft och svep med staven."],
      ["L", "Jordskred", "Ett tungt stavslag som slungar fienden uppåt."],
      ["K", "Blixtpuls", "Slå med blixtar runt dig och ditt totem."],
      [
        "A/D + K",
        "Andesteg",
        "Återvänd till ditt totem och förbruka det. Utan totem skickar du en vindstöt.",
      ],
      ["W + K", "Uppvind", "Rid på en virvelvind och lyft fiender."],
      ["S + K", "Åsktotem", "Placera ett totem i sex sekunder."],
      [
        "Q",
        "Åskstorm",
        "Kalla ner en storm runt dig och ditt totem. Varje fiende träffas en gång.",
      ],
    ],
  },
];
export const names = champions.map((h) => h.name);
const portraits = champions.map(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 240;
  return canvas;
});
export function portrait(index: number) {
  const result = portraits[index].cloneNode() as HTMLCanvasElement;
  result.getContext("2d")!.drawImage(portraits[index], 0, 0);
  result.setAttribute("aria-hidden", "true");
  return result;
}
const routes = [
  [
    "Märknål",
    "En kastnål ger en skuggmarkering.",
    "Bakhåll",
    "Rusa in och förbruka markeringarna för extra skada och kraft.",
  ],
  [
    "Ölfat",
    "Kasta ett fat som skadar fler fiender nära träffen.",
    "Vedklyvaren",
    "Lyft yxan med pansar och hugg tungt.",
  ],
  [
    "Komet",
    "Skjut en komet genom flera fiender.",
    "Kollaps",
    "Krossa fienden och spräng din utlagda runa.",
  ],
  [
    "Jaktkrok / Sökfjäder",
    "Pantern drar in sitt byte. Ugglans fjäder följer målet.",
    "Rovsprång / Tyfon",
    "Pantern studsar bakåt vid träff. Ugglan får ny höjd, hopp och återhämtning.",
  ],
  [
    "Retursköld",
    "Kasta skölden. Den kan träffa igen på vägen tillbaka.",
    "Bålverk",
    "Stöt framåt och återfå ett sköldblock vid träff.",
  ],
  [
    "Spritz",
    "Spruta tre droppar i en solfjäder.",
    "Champagnesmäll",
    "Skjut upp fienden och studsa bakåt av rekylen.",
  ],
  [
    "Blodstöld",
    "En blodkula läker 6 procentenheter vid träff.",
    "Avrättning",
    "Svärdshugget blir starkare mot fiender med minst 100 % skada.",
  ],
  [
    "Irrbloss",
    "Skjut en ande. En aktiv totem skjuter också.",
    "Andestamp",
    "Slå med en andevädur och placera en totem vid träffen.",
  ],
];
const signatures = [
  [],
  [
    "Markskalv",
    "Slå yxan i marken och kasta upp fiender framför dig.",
    "Öltunna",
    "Rusa fram med magen först och tackla bort motståndaren.",
  ],
  [
    "Reva",
    "Dra in fiender från alla håll.",
    "Prismastråle",
    "Skjut en lång, låg stråle genom ett prisma.",
  ],
  [
    "Klor / Virvelvind",
    "Panter slår med klorna och backar. Uggla lyfter i en fjädervirvel.",
    "Bett / Rovslag",
    "Panter hoppar fram och biter. Uggla lyfter med klorna först.",
  ],
  [
    "Sköldstöt",
    "Reflektera attacker under uppladdningen och slå med skölden.",
    "Domslut",
    "Slå upp fienden i en pelare av ljus.",
  ],
  [
    "Bubbelbad",
    "Skaka flaskan och skicka fienden uppåt i ett skumregn.",
    "Korkskott",
    "Skjut iväg korken rakt fram på långt håll.",
  ],
  [
    "Själaskörd",
    "Svep runt och läk 5 procentenheter per träffad fiende.",
    "Isvägg",
    "Res vassa isspetsar framför dig.",
  ],
  [
    "Rotgrepp",
    "Bind fiender på plats med rötter.",
    "Åsknedslag",
    "Kalla ner blixtar framför dig och vid din totem.",
  ],
];
export function showAbilities(i: number) {
  const detail = document.getElementById("details")!;
  const h = champions[i];
  detail.innerHTML =
    "<h3>" +
    h.name +
    "</h3><div>" +
    h.style +
    "</div>" +
    [
      ...h.moves.slice(0, 1),
      ...(i
        ? [
            ["J + K", signatures[i][0], signatures[i][1]],
            ["J J ↗J", signatures[i][2], signatures[i][3]],
          ]
        : h.moves.slice(1, 3)),
      ["J J ↗K", routes[i][0], routes[i][1]],
      ["J J ↗L", routes[i][2], routes[i][3]],
      ...h.moves.slice(i ? 1 : 3),
    ]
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
// Copy only the 3D layer immediately after rendering the fighter previews.
export function capturePortraits(source: HTMLCanvasElement) {
  portraits.forEach((canvas, i) => {
    const c = canvas.getContext("2d")!;
    c.clearRect(0, 0, 240, 240);
    c.drawImage(
      source,
      ((i + 0.5) * 1600) / names.length - 100,
      344,
      200,
      200,
      0,
      0,
      240,
      240,
    );
  });
}
