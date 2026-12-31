import type { Variety, Pot } from "./garden";

const petals = {
  sun: ["#b66028", "#ffb724", "#fff17e"],
  tulip: ["#ae3057", "#f44c79", "#ffb6b3"],
  star: ["#8531bb", "#c45eff", "#ffd5fc"],
  cap: ["#aa2632", "#fd4d41", "#ffeac9"],
  cactus: ["#2b7257", "#4eb763", "#bcf286"],
};
const glazes = {
  clay: ["#a6462e", "#ef7f44", "#ffc476"],
  sky: ["#3956a0", "#5cacf2", "#b1ecff"],
  rose: ["#b84073", "#fa84a1", "#ffd1d9"],
  lilac: ["#663da4", "#b790f4", "#ecdfff"],
};
const forms = {
  sun: [
    "...d.d.d...",
    "..dhlhlhd..",
    ".dhllcllhd.",
    "dhlfcccflhd",
    ".dlccbccld.",
    "dhlcbccclhd",
    ".dlcccccld.",
    "dhlfcccfhld",
    ".dhllcllhd.",
    "..dllhlld..",
    "...d.d.d...",
  ],
  tulip: [
    ".d...d...d.",
    ".hd.dhd.dl.",
    ".hldhhldll.",
    ".hllhlllld.",
    ".hllllllld.",
    ".hllllllld.",
    "..hllllld..",
    "...dlldd...",
    "....ddd....",
  ],
  star: [
    ".....h.....",
    "....hld....",
    "....hld....",
    "hhhhllllddd",
    ".hllfffldd.",
    "..hllflld..",
    "...hllld...",
    "..dllhlld..",
    "..dlh.dld..",
    ".dh.....dd.",
  ],
  cap: [
    "....ddd....",
    "..dllllld..",
    ".dlhhllhld.",
    ".llhhlllll.",
    "dllllllhhld",
    "dllhhllhhld",
    "dlllllllldd",
    ".ddddddddd.",
    "...hffff...",
    "...hcbcf...",
    "...hffff...",
  ],
  cactus: [
    "....ddd....",
    "...dhhld...",
    "...dhldd...",
    "...dhldd.d.",
    ".d.dhlld.hd",
    "hl.dhlld.hd",
    "hl.dhlld.ld",
    "hl.dhlllld.",
    "dhhhllldd..",
    ".ddllll....",
    "...dhld....",
    "...dlld....",
  ],
};
const leaves = [
  "hhhl...lhhh",
  "dlhll.llhld",
  ".dlll.llll.",
  "..ddllldd..",
  "....ddd....",
];
const potSprite = [
  "ddddddddddd",
  "hhhhhhhhhhL",
  "LhhLLLLLLLd",
  "dLLLLLLLLLd",
  ".ddddddddd.",
  ".LhLLLLLdd.",
  ".LhLLLLLdd.",
  ".LLLLLLLdd.",
  "..ddddddd..",
];
const outline = "#362439";
const green = ["#176452", "#5aca56", "#c2fa7a"];
export function Plant({
  seed,
  pot = "clay",
  stage = 3,
  preview = false,
}: {
  seed: Variety;
  pot?: Pot;
  stage?: number;
  preview?: boolean;
}) {
  const byColor = new Map<string, string>();
  function box(x: number, y: number, w: number, h: number, c: string) {
    byColor.set(
      c,
      (byColor.get(c) ?? "") +
        "M" +
        x +
        " " +
        y +
        "h" +
        w +
        "v" +
        h +
        "h-" +
        w +
        "Z",
    );
  }
  function paint(rows: string[], x: number, y: number, shades: string[]) {
    const [dark, base, light] = shades;
    const map: Record<string, string> = {
      d: dark,
      l: base,
      L: base,
      h: light,
      c: "#813b34",
      f: "#ffce84",
      b: outline,
    };
    rows.forEach((row, dy) =>
      [...row].forEach((token, dx) => {
        if (map[token]) box(x + dx, y + dy, 1, 1, map[token]);
      }),
    );
  }
  if (preview)
    paint(
      forms[seed],
      2,
      Math.round((15 - forms[seed].length) / 2),
      petals[seed],
    );
  else {
    const top = [17, 14, 11, 7][stage];
    box(9, top, 2, 21 - top, green[0]);
    box(9, top, 1, 20 - top, green[2]);
    if (stage === 0)
      paint(["hhl...lhh", "dllh.hlld", ".ddllldd."], 5, 16, green);
    else if (seed !== "cap" || stage < 3) paint(leaves, 4, 14, green);
    if (stage === 1) paint(["..hh.", ".hllh", ".dll.", "..d.."], 7, 10, green);
    if (stage === 2)
      paint([".h.h.", "hlllh", "hllld", "dllld", ".ddd."], 7, 7, petals[seed]);
    if (stage === 3) {
      if (seed === "cap") {
        box(7, 12, 5, 8, "#ffedbb");
        box(7, 12, 1, 8, "#dda476");
      }
      paint(
        forms[seed],
        4,
        seed === "sun" ? 2 : seed === "tulip" ? 4 : seed === "cap" ? 5 : 3,
        petals[seed],
      );
      if (seed === "cactus") paint([".h.", "hll", ".d."], 8, 1, petals.tulip);
    }
    paint(potSprite, 4, 19, glazes[pot]);
  }
  return (
    <svg
      viewBox={preview ? "0 0 15 15" : "0 0 19 29"}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {[...byColor].map(([c, d]) => (
        <path key={c} fill={c} d={d} />
      ))}
    </svg>
  );
}
