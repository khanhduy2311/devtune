import type { Wallpaper } from "./model";

// Draw on an integer pixel grid. Cache the skyline and architecture, then
// composite the small moving layers over it without redrawing every window.
type Ctx = CanvasRenderingContext2D;
const { round, floor, sin, cos, max, min, PI } = Math;
function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h)));
}
function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function dot(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  for (let d = -round(ry); d <= round(ry); d++) {
    const span = round(rx * Math.sqrt(max(0, 1 - (d * d) / (ry * ry))));
    box(c, x - span, y + d, span * 2 + 1, 1, color);
  }
}
function wire(
  c: Ctx,
  x: number,
  y: number,
  endX: number,
  endY: number,
  bend: number,
  color: string,
) {
  for (let n = 0; n <= endX - x; n++) {
    const u = n / (endX - x);
    box(c, x + n, y + (endY - y) * u + sin(PI * u) * bend, 1, 1, color);
  }
}
function seedRandom(seed: number) {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}
const palettes = {
  neon: [
    "#120637",
    "#471288",
    "#a032ba",
    "#ff89ba",
    "#77349e",
    "#411e70",
    "#231558",
    "#130d38",
    "#ffaddd",
    "#ff84ce",
  ],
  indigo: [
    "#070b2d",
    "#12185b",
    "#343795",
    "#9678da",
    "#393d87",
    "#282663",
    "#141841",
    "#0a0d29",
    "#8d8bff",
    "#69ccff",
  ],
  rain: [
    "#061326",
    "#0e2952",
    "#245783",
    "#65a0b0",
    "#294d72",
    "#1b3055",
    "#101e3c",
    "#080e25",
    "#96dcff",
    "#5df4e8",
  ],
  dawn: [
    "#1a1344",
    "#5a427e",
    "#e17e9c",
    "#ffd5a3",
    "#904e86",
    "#563468",
    "#311e50",
    "#190f30",
    "#ffd7ab",
    "#ffbca2",
  ],
  day: [
    "#1f4984",
    "#457fbe",
    "#77c3db",
    "#fff2ca",
    "#6c94b1",
    "#4373a2",
    "#273f76",
    "#151e48",
    "#ffdfcc",
    "#9beffa",
  ],
};
export function skyAt(hour: number, mode: Wallpaper, cover: number) {
  if (mode === "rain") return "rain";
  if (mode === "auto") {
    if (hour >= 7 && hour < 16) return "day";
    if ((hour >= 5 && hour < 7) || (hour >= 16 && hour < 19)) return "dawn";
    if (hour >= 19 && hour < 22) return "neon";
    return "indigo";
  }
  return cover === 1 || cover === 5 ? "indigo" : "neon";
}

function cat(
  c: Ctx,
  x: number,
  y: number,
  height: number,
  t: number,
  playing: boolean,
  accent: string,
  energy: number,
) {
  const s = max(0.6, height / 42);
  const dark = "#100d27",
    shade = "#191532",
    edge = "#967dcf",
    pink = "#ef97df";
  const bob = playing ? round(s * (0.6 * sin(t * 4) + energy * 1.6)) : 0;
  const pulse = playing ? 0.5 + 0.5 * sin(t * 3) : 0.2;
  const b = (dx: number, dy: number, w: number, h: number, color: string) =>
    box(c, x + dx * s, y + dy * s, w * s, h * s, color);
  const oval = (dx: number, dy: number, w: number, h: number, color: string) =>
    dot(c, x + dx * s, y + dy * s, w * s, h * s, color);
  // The tail curls back toward the ledge. Its base stays fixed on the hip.
  for (const outline of [true, false])
    for (let i = 0; i <= 54; i++) {
      const a = i / 54;
      const phase = a * PI * 1.23;
      const swing =
        sin(t * (playing ? 2.45 : 0.92)) * a * a * (playing ? 5 : 1.6);
      const tx = 5 + a * 13 + 11 * sin(phase);
      const ty = -6 + 10 * (1 - cos(phase)) * 0.57 + swing;
      if (outline) oval(tx, ty - 0.7, 2.4, 2.4, edge);
      else oval(tx, ty, 2.25, 2.1, dark);
    }
  oval(0, -10, 10.2, 11.8, edge);
  oval(0.8, -10, 10, 11.8, dark);
  b(-9, -6, 19, 6, dark);
  b(-6, -2, 4, 2, shade);
  b(3, -2, 5, 2, shade);
  b(-7, -19, 14, 5, shade);
  b(-7, -18, 14, 1.6, accent);
  b(-1, -17, 2, 2, "#ffe1a2");
  y += bob;
  for (const sign of [-1, 1]) {
    for (let r = 0; r < 15; r++) {
      const width = Math.min(9, r * 0.65 + 1);
      const start = sign < 0 ? -10 : 10 - width;
      b(start, -44 + r, width, 1.25, r < 2 ? pink : edge);
      if (r > 2)
        b(start + 1, -44 + r, width - 1.9, 1.25, r < 10 ? "#5c386b" : dark);
    }
  }
  oval(0, -28, 11, 9, edge);
  oval(0.25, -27.55, 10.8, 8.95, dark);
  oval(-1, -26.8, 8.8, 6.7, shade);
  const blink = t % 5 > 4.82 || (!playing && t % 9 > 6);
  for (const sign of [-1, 1]) {
    const dx = sign * 4 - 1;
    b(dx - 1, -27, 2, blink ? 1 : 3, "#ffdd9a");
    if (!blink) b(dx - 1, -27, 1, 1, "#fffcf0");
    for (let j = 0; j < 2; j++)
      b(sign * 9 - (sign < 0 ? 5 : 0), -24 + j * 2, 5, 1, edge);
  }
  b(-1.8, -24, 2, 1, pink);
  b(-1.3, -23, 1, 0.7, edge);
  b(-2.5, -22.5, 1.4, 0.6, edge);
  b(-0.2, -22.5, 1.4, 0.6, edge);
  // Headphone band, soft rim lights and a pair of small equalizer LEDs.
  for (let i = -11; i <= 11; i += 0.35) {
    const dy = -28 - Math.sqrt(max(0, 121 - i * i));
    b(i, dy, 1.1, 2.1, dark);
    b(i, dy - 0.8, 1, 1, accent);
  }
  for (const sign of [-1, 1]) {
    const dx = sign * 11;
    oval(dx, -27, 3.6, 5.4, "#342554");
    oval(dx, -27, 2.75, 4.3, accent);
    oval(dx, -27, 2, 3, "#241d44");
    b(dx - 0.5, -27 - pulse, 1, 1 + 2 * pulse, "#9cfbea");
    if (playing) glow(c, x + dx * s, y - 27 * s, 6 * s, accent + "48");
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      b(side < 0 ? -15 : 6, -23 + j * 1.7, 8, 0.45, "#e1c3ff9f");
  }
  if (playing) {
    for (let k = 0; k < 2; k++) {
      const a = (t * 0.39 + k * 0.5) % 1;
      const u = 17 + 5 * sin(a * PI + k),
        v = -25 - 20 * a;
      c.globalAlpha = 0.86 * Math.sin(a * PI);
      b(u, v, 3, 2, accent);
      b(u + 2, v - 5, 1, 6, accent);
      b(u + 3, v - 5, 2, 1, accent);
      c.globalAlpha = 1;
    }
  }
}
function rain(c: Ctx, w: number, h: number, drops: number[][], t: number) {
  c.fillStyle = "#06143535";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < drops.length; i++) {
    const [x0, y0, v] = drops[i];
    if (i % 7 === 0) {
      // Larger drops stick to the glass briefly, then slide down a trail.
      const cycle = (t * v + y0) % 9;
      const y = (y0 + max(0, cycle - 6) ** 2 * h * 0.12) % h;
      const x = x0 + sin(y * 0.16) * 0.7;
      const size = v > 1 ? 1.6 : 1;
      box(c, x, y - 6, 1, 5, "#bce8ff23");
      dot(c, x, y, size, size * 1.6, "#99e4ff42");
      box(c, x, y + 1, 1, 1, "#cbf1ffb0");
      box(c, x - 1, y - 1, 1, 1, "#19355893");
      continue;
    }
    const y = ((y0 + t * h * v * 1.22) % (h + 10)) - 6;
    const x = (x0 + w - y * 0.11) % w;
    box(c, x, y, 1, v * 6, v > 1 ? "#caeeff63" : "#8cc9ff40");
    if (v > 1) box(c, x + 1, y - 3, 1, 3, "#cbe3ff39");
  }
}

export function makeCity(
  w: number,
  h: number,
  mode: Wallpaper,
  cover: number,
  hour: number,
  accent: string,
) {
  const rnd = seedRandom(537 + cover * 367);
  const sky = skyAt(hour, mode, cover);
  const colors = palettes[sky];
  const isDay = sky === "day",
    dusk = sky === "dawn";
  const base = document.createElement("canvas");
  base.width = w;
  base.height = h;
  const c = base.getContext("2d")!;
  const tall = w / h < 1.28;
  const narrow = w / h < 2.5;
  const horizon = round(h * (tall ? 0.69 : 0.63));
  const cx = round(w * (tall ? 0.73 : narrow ? 0.775 : 0.785));
  const floorY = round(h * (tall ? 0.79 : 0.82));
  const moonX = round(w * (tall ? 0.74 : narrow ? 0.65 : 0.635));
  const moonY = round(h * (tall ? 0.28 : 0.29));
  const moonR = max(6, round(min(w * 0.068, h * 0.104)));
  const skyFill = c.createLinearGradient(0, 0, 0, horizon);
  for (const [i, f] of [0, 0.48, 0.78, 1].entries())
    skyFill.addColorStop(f, colors[i]);
  c.fillStyle = skyFill;
  c.fillRect(0, 0, w, h);
  glow(c, moonX, horizon, h * 0.67, colors[8] + "56");
  const stars: Array<[number, number, number]> = [];
  if (!isDay) {
    for (let i = 0; i < (w * h) / 182; i++) {
      const x = floor(rnd() * w),
        y = floor(rnd() * h * 0.54);
      if ((x - moonX) ** 2 + (y - moonY) ** 2 < (moonR + 1) ** 2) continue;
      const hot = rnd();
      box(
        c,
        x,
        y,
        1,
        1,
        hot < 0.45 ? "#cabaff56" : hot < 0.83 ? "#e6cbffaf" : "#fff7f0",
      );
      if (hot > 0.96) stars.push([x, y, rnd() * 7]);
    }
  }
  const moon =
    isDay || dusk ? "#fff1be" : sky === "rain" ? "#c3e9ff" : "#fff1d6";
  glow(c, moonX, moonY, moonR * 2.9, moon + "45");
  glow(c, moonX, moonY, moonR * 1.5, moon + "4a");
  for (let y = -moonR; y <= moonR; y++)
    for (let x = -moonR; x <= moonR; x++) {
      if (x * x + y * y > moonR * moonR) continue;
      if (
        !isDay &&
        !dusk &&
        (x + moonR * 0.41) ** 2 + (y + moonR * 0.35) ** 2 < (moonR * 0.99) ** 2
      )
        continue;
      box(c, moonX + x, moonY + y, 1, 1, y > moonR * 0.74 ? colors[8] : moon);
    }
  // Broad terraces of clouds catch a very thin, warm horizon light.
  for (let i = 0; i < w / 7; i++) {
    const x = floor(rnd() * w),
      y = floor(h * (0.32 + rnd() * 0.31));
    const width = round((rnd() * 0.55 + 0.08) * h);
    if (y < moonY + moonR + 2 && x < moonX + moonR && x + width > moonX - moonR)
      continue;
    const size = round(h * 0.012) + 1;
    const ink = isDay ? "#e5f5ff" : i % 2 ? colors[8] : colors[1];
    for (let row = 0; row < 3; row++) {
      box(
        c,
        x + row * width * 0.09,
        y - row * size,
        width * (1 - row * 0.25),
        size,
        ink + (row === 0 ? "38" : "24"),
      );
    }
    if (i % 3 === 0)
      box(c, x + width * 0.25, y + 1, width * 0.45, 1, colors[8] + "65");
  }
  const flashes: Array<[number, number, number]> = [];
  const beacon: Array<[number, number]> = [];
  const lights = [
    colors[8],
    "#ffd3a3",
    "#9784ff",
    colors[9],
    "#fff1cc",
    "#fd76c6",
  ];
  for (let layer = 0; layer < 4; layer++) {
    const ink = colors[layer + 4];
    let x = -1;
    const scale = max(1, round(h / 225));
    while (x < w) {
      const width = round((0.045 + 0.065 * rnd() + 0.027 * layer) * h);
      const height = rnd() * (0.1 + layer * 0.035);
      const y = round(
        horizon + h * (0.05 * layer - height) + 0.032 * h * sin(x * 17),
      );
      box(c, x, y, width, h, ink);
      box(c, x, y, round(width * 0.26), h, "#00062738");
      box(c, x, y, width, 1, colors[8] + "5b");
      if (rnd() > 0.4) {
        box(c, x + width * 0.4, y - 3 * scale, width * 0.41, 3 * scale, ink);
        if (rnd() > 0.52) {
          const top = y - round((0.06 + 0.1 * rnd()) * h);
          box(c, x + width * 0.6, top, 1, y - top, ink);
          if (layer > 0) beacon.push([round(x + width * 0.6), top]);
        }
      }
      if (rnd() > 0.66 && layer > 1) {
        const neonColor = rnd() > 0.45 ? colors[9] : "#e085ff";
        box(c, x + 1, y + 2, 1, h * 0.14, neonColor + "c0");
        box(c, x + 1, y + 2, width - 2, 1, neonColor + "a0");
      }
      const colStep = scale * (layer < 2 ? 3 : 4);
      const rowStep = scale * (layer < 2 ? 3 : 5);
      for (let row = y + 3; row < h; row += rowStep) {
        const hue = lights[floor(rnd() * lights.length)];
        for (let col = x + scale * 2; col < x + width - 2; col += colStep) {
          const on = rnd();
          if (on < 0.41) continue;
          const color =
            on > 0.76
              ? layer > 1
                ? hue + "ca"
                : hue + "a2"
              : colors[8] + "39";
          box(c, col, row, colStep - scale, scale * (layer > 1 ? 2 : 1), color);
          if (on > 0.987) flashes.push([col, row, rnd() * 10]);
        }
      }
      x += max(4, width + floor(rnd() * 3) - 1);
    }
  }
  // A lattice radio mast on the far side of the river.
  const tx = round(w * (tall ? 0.37 : 0.525)),
    top = round(horizon - h * 0.205);
  for (let y = 0; y < h * 0.42; y++) {
    const width = max(0, (y - h * 0.05) * 0.13);
    box(c, tx - width, top + y, 1, 1, colors[6]);
    box(c, tx + width, top + y, 1, 1, colors[6]);
    box(c, tx + sin(y * 0.42) * width, top + y, 1, 1, "#fd7799");
    if (y % 5 === 0) box(c, tx - width, top + y, 2 * width, 1, colors[5]);
  }
  box(c, tx - 3, top + h * 0.11, 7, 2, "#ff86b6");
  beacon.push([tx, top]);
  const poleX = round(w * 0.944),
    poleY = round(h * 0.16);
  const near = "#0c0923";
  const pWidth = max(2, round(h * 0.019));
  box(c, poleX, poleY, pWidth, h, near);
  for (const offset of [0.03, 0.115, 0.29]) {
    const y = round(poleY + offset * h);
    box(c, poleX - pWidth * 3, y, pWidth * 7, 2, near);
    box(c, poleX - pWidth * 2, y - 2, pWidth, 2, near);
    wire(c, cx - h * 0.02, floorY - h * 0.12, poleX, y + 1, 0.055 * h, near);
    wire(c, poleX, y, w, y - h * 0.072, 0.008 * h, near);
  }
  box(c, poleX - pWidth * 2, poleY + h * 0.145, pWidth * 2, h * 0.11, near);
  const roof = round(max(w * 0.42, cx - min(h * 0.375, w * 0.165)));
  box(c, roof + 6, floorY, w, h, near);
  box(c, roof, floorY + 4, w, 6, near);
  box(c, roof + 5, floorY, w, 2, colors[8]);
  box(c, roof + 4, floorY + 2, w, 2, colors[5]);
  for (let u = roof + 8; u < w; u += round(h * 0.18)) {
    box(c, u, floorY + 2, 1, 7, near);
    box(c, u + 2, floorY + 9, h * 0.17, 1, "#3d2b6b");
    box(c, u + 2, floorY + 10, h * 0.17, h * 0.08, "#201841");
    box(c, u + 2, floorY + 10, 2, h * 0.08, "#49306a");
  }
  const drops = Array.from({ length: Math.ceil((w * h) / 166) }, () => [
    rnd() * w,
    rnd() * h,
    rnd() + 0.35,
  ]);
  return function draw(target: Ctx, t: number, moving: boolean, pulse: number) {
    target.drawImage(base, 0, 0);
    for (const [x, y, phase] of stars) {
      const brightness = sin(t * 1.8 + phase);
      if (brightness > 0.2) {
        const r = brightness > 0.86 ? 2 : 1;
        box(target, x - r, y, 2 * r + 1, 1, "#cebaffbd");
        box(target, x, y - r, 1, 2 * r + 1, "#e4cfffce");
        box(target, x, y, 1, 1, "#fffee8");
      }
    }
    for (const [x, y, phase] of flashes) {
      if (y < floorY && sin(t * 0.85 + phase * 3) > 0.55)
        box(target, x, y, 2, 1, "#ffe49d");
    }
    for (const [x, y] of beacon) {
      if ((t + x) % 3.1 < 1.35) {
        glow(target, x, y, 5, "#ff3878ab");
        box(target, x, y, 1, 1, "#ffacb9");
      }
    }
    const sec = (t + 1.1) % 13;
    if (sec < 2.4 && !isDay) {
      const m = sec / 2.4;
      const x = w * (0.56 - 0.32 * m),
        y = h * (0.06 + 0.4 * m);
      target.globalAlpha = Math.sin(PI * m);
      for (let i = 0; i < 30; i++)
        box(
          target,
          x + i,
          y - i * 0.41,
          1,
          1,
          i < 3 ? "#fff9dd" : i < 14 ? "#d5fdff99" : "#a2b6ff54",
        );
      target.globalAlpha = 1;
    }
    cat(
      target,
      cx,
      floorY,
      min(h * 0.395, w * (tall ? 0.34 : 0.205)),
      t,
      moving,
      accent,
      pulse,
    );
    if (mode === "rain") rain(target, w, h, drops, t);
  };
}
