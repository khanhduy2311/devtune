import type { Sky } from "./garden.ts";

// Draw at native pixel resolution. All the scenery is deterministic so that
// tending one plant or switching light never moves the other plants.
export const gardenWidth = 240,
  gardenHeight = 112;
const light = {
  day: [
    "#60a8e5",
    "#a4e3f4",
    "#ffefd1",
    "#fffde6",
    "#dfedf3",
    "#99add8",
    "#818ec5",
    "#566fae",
    "#447d99",
    "#27637e",
    "#7dd1db",
    "#b9f5e7",
    "#40684b",
    "#599159",
    "#8bba5b",
    "#c4dc78",
    "#75a153",
    "#4c7644",
    "#a75763",
    "#dc757c",
    "#fa9f9b",
    "#ffcbad",
  ],
  sunset: [
    "#835cb4",
    "#f68a99",
    "#ffd68c",
    "#fff1bc",
    "#ffc49c",
    "#cc809e",
    "#a96a9a",
    "#80548e",
    "#714580",
    "#533e72",
    "#e4819c",
    "#ffca8f",
    "#514454",
    "#8e6254",
    "#c28559",
    "#f8c371",
    "#af7758",
    "#865356",
    "#6e3b63",
    "#b3476d",
    "#ed6a86",
    "#feae8d",
  ],
  night: [
    "#19153f",
    "#4f448d",
    "#b489bc",
    "#fff4bc",
    "#8a80bb",
    "#625591",
    "#49487e",
    "#333264",
    "#26315f",
    "#1b234d",
    "#404f9b",
    "#8aaffb",
    "#21325c",
    "#2b4b69",
    "#47768c",
    "#6aacb0",
    "#3b5f7e",
    "#274166",
    "#342453",
    "#583677",
    "#8151ae",
    "#bc8ada",
  ],
};
export function paintGarden(ctx: CanvasRenderingContext2D, sky: Sky) {
  let seed = 48322;
  const rand = (max: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * max);
  };
  const p = light[sky],
    w = gardenWidth,
    night = sky === "night";
  const rect = (
    x: number,
    y: number,
    width: number,
    height: number,
    c: string,
  ) => {
    ctx.fillStyle = c;
    ctx.fillRect(
      Math.round(x),
      Math.round(y),
      Math.round(width),
      Math.round(height),
    );
  };
  function oval(x: number, y: number, rx: number, ry: number, c: string) {
    for (let i = -ry; i <= ry; ++i) {
      const size = Math.round(rx * Math.sqrt(1 - (i * i) / (ry * ry)));
      rect(x - size, y + i, size * 2 + 1, 1, c);
    }
  }
  const skyTint = ctx.createLinearGradient(0, 0, 0, 52);
  skyTint.addColorStop(0, p[0]);
  skyTint.addColorStop(0.56, p[1]);
  skyTint.addColorStop(1, p[2]);
  ctx.fillStyle = skyTint;
  ctx.fillRect(0, 0, w, 56);
  for (let i = 0; i < 64; i++) {
    const x = rand(w),
      y = rand(32);
    if (night) {
      rect(x, y, 1, 1, p[3]);
      if (i % 12 === 0) {
        rect(x - 1, y, 3, 1, p[4]);
        rect(x, y - 1, 1, 3, p[3]);
      }
    }
  }
  for (let i = 4; i >= 0; i--) {
    ctx.globalAlpha = i ? 0.11 : 1;
    oval(165, 19, 10 + 3 * i, 10 + 3 * i, p[3]);
  }
  ctx.globalAlpha = 1;
  if (night) oval(169, 15, 8, 8, p[0]);
  function cloud(x: number, y: number, width: number) {
    ctx.globalAlpha = night ? 0.3 : 0.92;
    for (let i = 0; i < width; i += 4) {
      const h = Math.round(2 + Math.sin((i / width) * Math.PI) * (2 + rand(7)));
      rect(x + i, y - h, 7, h, p[3]);
      rect(x + i, y - h + 2, 7, h - 1, p[4]);
      if (rand(4) === 0) rect(x + i + 3, y + 3, 7, 1, p[3]);
    }
    ctx.globalAlpha = 1;
  }
  cloud(14, 16, 36);
  cloud(61, 10, 20);
  cloud(99, 23, 38);
  cloud(183, 26, 31);
  cloud(40, 29, 28);
  for (let i = 0; i < 4; i++) {
    const x = 93 + i * 7,
      y = 11 + rand(7);
    rect(x, y, 1, 1, p[8]);
    rect(x + 1, y + 1, 2, 1, p[8]);
    rect(x + 3, y, 1, 1, p[8]);
  }
  // The two sides of each peak are lit differently.
  function peak(x: number, y: number, r: number) {
    for (let i = -r; i <= r; i++) {
      const top = y + Math.floor(Math.abs(i) * 0.66 + rand(2));
      if (top > 53) continue;
      rect(x + i, top, 1, 54 - top, p[i < 0 ? 6 : 5]);
      if (Math.abs(i) < 12)
        rect(
          x + i,
          top,
          1,
          Math.max(0, 6 - Math.abs(i) / 2 + rand(3)),
          i < 0 ? p[4] : p[3],
        );
      if (i < 0 && i % 4 === 0) rect(x + i, top + 6, 1, rand(4), p[5]);
    }
  }
  peak(62, 24, 55);
  peak(95, 31, 41);
  peak(185, 30, 49);
  peak(212, 22, 49);
  for (let x = 0; x < w; x++) {
    const y = 45 + Math.round(Math.sin(x / 22) * 3 + Math.sin(x / 8) * 1.4);
    rect(x, y, 1, 55 - y, p[7]);
    const h = rand(6);
    rect(x, 50 - h + Math.floor(3 * Math.sin((x + 14) / 24)), 1, 9 + h, p[8]);
    rect(x, 51 + rand(3), 1, 6, p[9]);
  }
  rect(0, 54, w, 17, p[10]);
  for (let i = 0; i < 134; i++)
    rect(rand(w), 54 + rand(14), 1 + rand(10), 1, i % 4 ? p[11] : p[5]);
  for (let i = 0; i < 10; i++)
    rect(165 - 10 + rand(12), 54 + i, 4 + rand(15), 1, p[3]);
  // Pines along the water and a wooden fence on the bank.
  for (let i = 0; i < 45; i++) {
    const x = rand(w),
      y = 54 + rand(11);
    const tall = Math.round(4 + Math.abs(120 - x) / 8) + rand(7);
    if (x > 90 && x < 168) continue;
    for (let row = 0; row < tall; row++) {
      const r = Math.floor(row * 0.23 + (row % 5) / 3);
      rect(x - r, y - tall + row, 2 * r + 1, 1, i % 2 ? p[8] : p[9]);
      rect(x + r - 1, y - tall + row, 1, 1, p[13]);
    }
  }
  rect(0, 64, w, 48, p[13]);
  const wood = night ? "#493856" : "#96504b",
    woodHi = night ? "#976181" : "#e99264";
  for (const y of [61, 66]) {
    rect(0, y, w, 3, wood);
    rect(0, y, w, 1, woodHi);
  }
  for (let x = 4; x < w; x += 14) {
    rect(x, 58, 5, 14, wood);
    rect(x, 58, 4, 12, woodHi);
    rect(x + 1, 57, 3, 2, woodHi);
    rect(x + 2, 61, 1, 1, wood);
    rect(x + 2, 66, 1, 1, wood);
  }
  for (let x = 0; x < w; x += 2) {
    const y = 68 + rand(4);
    rect(x, y, 2, 111 - y, p[16]);
    rect(x, y, 2, 2, p[15]);
  }
  for (let i = 0; i < 570; i++)
    rect(rand(w), 70 + rand(41), 1 + rand(4), 1, p[13 + rand(3)]);
  // Flowering branches frame the mountains, with small flecks of reflected light.
  function tree(edge: number, dir: number) {
    for (let y = 5; y < 87; y++) {
      const x = edge + dir * (3 + Math.round(Math.sin(y / 13) * 3));
      rect(x - 5, y, 10, 1, "#472c49");
      rect(x + dir * 2, y, 3, 1, wood);
      if (y < 51) rect(x + dir * (51 - y) - 2, y, 5, 1, "#583450");
    }
    for (let i = 0; i < 48; i++) {
      const x = edge + dir * rand(54),
        y = rand(Math.max(4, 49 - Math.abs(edge - x)));
      const r = 6 + rand(11);
      oval(x, y, r, r - 2, p[18]);
      oval(x, y - 3, r - 1, r - 3, p[19]);
      oval(x + dir * 2, y - 6, r - 3, r - 5, p[20]);
      for (let k = 0; k < 19; k++)
        rect(
          x + rand(r * 2) - r,
          y + rand(r) - r,
          1 + rand(3),
          1 + rand(2),
          p[19 + rand(3)],
        );
    }
  }
  tree(0, 1);
  tree(239, -1);
  for (const dir of [-1, 1])
    for (let i = 0; i < 15; i++) {
      const x = (dir > 0 ? 0 : w - 1) + dir * rand(18);
      const y = 64 + rand(17);
      oval(x, y, 6, 6, p[12]);
      oval(x, y - 3, 5, 4, p[13]);
      rect(x - 2, y - 6, 4, 1, p[14]);
    }
  // Brick path with patches of moss.
  rect(0, 94, w, 19, p[17]);
  for (let y = 95; y < 112; y += 6)
    for (let x = -(y % 4) * 4; x < w; x += 15) {
      const fill = night
        ? ["#4b4b78", "#575582", "#4e517d"]
        : sky === "day"
          ? ["#f6c487", "#d99871", "#e8ae79"]
          : ["#cc806e", "#b56566", "#dd8e71"];
      rect(x, y, 14, 5, fill[rand(3)]);
      rect(x + 1, y, 12, 1, night ? p[6] : p[4]);
      rect(x + rand(10), y + 3, 3, 1, woodHi);
    }
  for (let i = 0; i < 90; i++) {
    const x = rand(w),
      y = rand(2) === 0 ? 93 : 109;
    rect(x, y + rand(3), 2 + rand(5), 1 + rand(3), p[13 + rand(3)]);
  }
  for (let i = 0; i < 45; i++) {
    const x = rand(w),
      y = 73 + rand(21);
    rect(x, y - 2, 1, 3, p[12]);
    rect(x - 1, y - 4, 3, 2, i % 3 ? p[21] : p[3]);
    rect(x, y - 3, 1, 1, "#ffbd5e");
  }
}
