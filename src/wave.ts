import type { Track, WaveStyle } from "./model";

// Three related colors for each theme, brightest on the part already heard.
const gradients = [
  ["#8bb4ff", "#b69aff", "#f497e0"],
  ["#49cdea", "#69e8bc", "#cff68e"],
  ["#c498ff", "#ff93c5", "#ffc18c"],
  ["#938bff", "#7abaff", "#69f0da"],
  ["#ff819b", "#ffb474", "#ffe797"],
];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const tau = 2 * Math.PI;
const { sin, cos } = Math;

export function seedOf(key: string) {
  let seed = 0;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  return seed / 997;
}

// Sample the stored amplitude outline independently of the device's pixel density.
// For a video the seeded profile is decorative, based on the ID, never its audio.
export function profileAt(
  peaks: Track["peaks"],
  seed: number,
  position: number,
) {
  const u = clamp(position);
  if (peaks?.length) {
    const index = u * (peaks.length - 1);
    const i = Math.floor(index);
    const p = peaks[i] + ((peaks[i + 1] ?? peaks[i]) - peaks[i]) * (index - i);
    return clamp(Math.sqrt(p / 100));
  }
  const a = seed * tau;
  return (
    0.56 +
    0.2 * sin(u * 52 + a) +
    0.16 * cos(u * 127 - 2 * a) +
    0.08 * sin(u * 250 + 6 * a)
  );
}

export function buildWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  track: Track | undefined,
  mode: WaveStyle,
  theme: number,
) {
  const mini = !track;
  const seed = seedOf(track?.id ?? "preview");
  const count = Math.max(
    12,
    Math.round(width / (mode === "pixel" ? (mini ? 5 : 6) : mini ? 3.8 : 4.1)),
  );
  const step = width / count;
  const center = height / 2;
  const profile = new Float32Array(count);
  const peaks = new Float32Array(count);
  const values = new Float32Array(count);
  const a = tau * seed;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const bias =
      0.66 +
      0.22 * sin(tau * u * (mini ? 2 : 6) + a) +
      0.12 * cos(tau * u * (mini ? 3 : 12.5) - a);
    const grain = 0.84 + 0.11 * sin(13 * a + i * 2.38) + 0.05 * cos(i * 4.98);
    profile[i] =
      (0.13 + 0.97 * profileAt(track?.peaks, seed, u)) * bias * grain;
  }
  const colors = gradients[theme] ?? gradients[0];
  const tint = ctx.createLinearGradient(0, 0, width, 0);
  tint.addColorStop(0, colors[0]);
  tint.addColorStop(0.53, colors[1]);
  tint.addColorStop(1, colors[2]);
  let last = -1;
  let bass = 0;

  function envelope(
    time: number,
    moving: boolean,
    levels: Float32Array | null,
  ) {
    const dt = Math.max(0, Math.min(0.1, time - last));
    const beat = Math.pow(
      0.5 + 0.5 * cos((time * (1.1 + 0.48 * seed) + seed) * tau),
      5,
    );
    const low = levels
      ? (levels[2] + levels[5] + levels[8] + levels[11]) * 0.25
      : 0.14 + beat * 0.54;
    bass = moving ? low : 0;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const body = profile[i];
      const shape =
        0.5 +
        0.29 * sin(u * 31 + a - 3.1 * time) +
        0.21 * sin(u * 61 + 2 * a + time * 2.5);
      // A travelling swell and the live spectrum keep neighboring columns coherent.
      const freq = Math.abs(2 * ((u * 2.5 + 0.12) % 1) - 1);
      const band = levels
        ? levels[Math.round(freq * (levels.length - 1))]
        : 0.5 +
          0.28 * sin(u * 89 - time * 5 + a) +
          0.22 * sin(u * 39 + time * 6 - a);
      const swell =
        0.5 + 0.5 * cos(u * 38 - time * 3.7 + sin(12 * u + time) + a);
      const active =
        0.06 +
        shape * (0.32 + 0.28 * bass) +
        0.42 * band +
        0.095 * sin(i * 1.72 + time * 5 + a);
      const target = clamp(
        moving
          ? (body * 0.6 + active * 0.71) * (0.64 + swell * 0.59)
          : 0.06 + body,
      );
      const reset = last < 0 || time < last || time - last > 0.35 || !moving;
      const speed = target > values[i] ? 21 : 9;
      values[i] = reset
        ? target
        : target + (values[i] - target) * Math.exp(-speed * dt);
      peaks[i] = reset ? target : Math.max(values[i], peaks[i] - dt * 0.58);
    }
    last = time;
  }

  function bars() {
    ctx.lineCap = "round";
    ctx.lineWidth = Math.min(3.2, step * 0.64);
    ctx.strokeStyle = tint;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step;
      const r = Math.max(0.45, ((height - ctx.lineWidth - 2) * values[i]) / 2);
      ctx.moveTo(x, center - r);
      ctx.lineTo(x, center + r);
    }
    ctx.stroke();
  }

  function pixels() {
    const cells = Math.max(4, Math.floor((height - 2) / 4));
    const h = (height - 2) / cells;
    const w = Math.max(1, Math.floor(step) - 1.5);
    ctx.fillStyle = tint;
    for (let i = 0; i < count; i++) {
      const x = Math.round(i * step + (step - w) / 2);
      const size = Math.max(1, Math.round(values[i] * cells));
      for (let j = 0; j < size; j++)
        ctx.fillRect(x, height - 1 - (j + 1) * h, w, h - 1.1);
      if (peaks[i] * cells > size + 1) {
        ctx.fillRect(x, height - 1 - Math.round(peaks[i] * cells) * h, w, 1.25);
      }
    }
  }

  function ribbon(time: number) {
    const length = Math.max(90, Math.ceil(width / 2));
    const cycles = mini ? 1.65 : 4.3;
    ctx.lineJoin = "round";
    for (let layer = 4; layer >= 0; layer--) {
      const k = layer / 4;
      ctx.beginPath();
      for (let i = 0; i <= length; i++) {
        const u = i / length;
        const pos = u * (count - 1);
        const idx = Math.floor(pos);
        const magnitude =
          values[idx] +
          ((values[idx + 1] ?? values[idx]) - values[idx]) * (pos - idx);
        const phase = u * tau * cycles - 2.9 * time + a;
        const y =
          0.56 * sin(phase + k * 2.35) +
          0.3 * sin(phase * 1.73 + time * 2.7 - k * 3.6) +
          0.14 * cos(phase * 2.9 + time * 4 + k);
        const taper = Math.min(
          1,
          Math.sqrt(Math.max(0, sin(u * Math.PI))) * 1.9,
        );
        const amp = center * (0.68 + 0.36 * magnitude + 0.09 * bass) * taper;
        ctx.lineTo(u * width, center + y * amp);
      }
      ctx.strokeStyle = tint;
      ctx.lineWidth = layer === 0 ? 2 : 1.15;
      ctx.globalAlpha = layer === 0 ? 1 : 0.27 + 0.32 * k;
      ctx.stroke();
      ctx.lineTo(width, center);
      ctx.lineTo(0, center);
      ctx.closePath();
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = tint;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return (
    time: number,
    progress: number,
    moving: boolean,
    levels: Float32Array | null,
  ) => {
    envelope(time, moving, levels);
    ctx.clearRect(0, 0, width, height);
    if (mode === "ribbon") ribbon(time);
    else if (mode === "pixel") pixels();
    else bars();
    if (mini) return;
    const x = clamp(progress) * width;
    // Dim the unplayed portion while leaving a soft leading edge at the cursor.
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(22,21,36,.49)";
    ctx.fillRect(x, 0, width - x, height);
    ctx.globalCompositeOperation = "source-over";
    if (track.duration > 0) {
      const r = 18 + 12 * bass;
      const glow = ctx.createRadialGradient(x, center, 0, x, center, r);
      glow.addColorStop(0, colors[1] + "75");
      glow.addColorStop(1, colors[1] + "00");
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, 0, r * 2, height);
      const cursor = Math.max(1.25, Math.min(width - 1.25, x));
      ctx.fillStyle = "#f6f3ff";
      ctx.fillRect(cursor - 1, 1, 2, height - 2);
      if (x > 3 && width - x > 3) {
        ctx.beginPath();
        ctx.arc(x, center, 2.75 + bass, 0, tau);
        ctx.fill();
      }
    }
  };
}
