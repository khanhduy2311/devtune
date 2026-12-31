import type { CSSProperties } from "react";
import type { Library } from "./model.ts";

// The first six positions are part of existing local libraries and sync data.
export const palettes = [
  {
    name: "Midnight",
    bg: "#0e0e13",
    side: "#131318",
    panel: "#19191f",
    accent: "#b69aff",
    left: "#8bb4ff",
    right: "#f497e0",
  },
  {
    name: "Mint",
    bg: "#0a1315",
    side: "#0f1c1c",
    panel: "#172726",
    accent: "#67debb",
    left: "#49cdea",
    right: "#cff68e",
  },
  {
    name: "Rose",
    bg: "#150f17",
    side: "#201421",
    panel: "#2a1c2b",
    accent: "#ff97bf",
    left: "#c498ff",
    right: "#ffc18c",
  },
  {
    name: "Blue",
    bg: "#0b111d",
    side: "#111a2b",
    panel: "#182339",
    accent: "#7abaff",
    left: "#938bff",
    right: "#69f0da",
  },
  {
    name: "Ember",
    bg: "#16100e",
    side: "#211916",
    panel: "#30231e",
    accent: "#ffb474",
    left: "#ff819b",
    right: "#ffe797",
  },
  {
    name: "Cyberpunk",
    bg: "#0b071a",
    side: "#160d2a",
    panel: "#211439",
    accent: "#ff75e5",
    left: "#42eefb",
    right: "#fff46d",
  },
  {
    name: "Dracula",
    bg: "#1d1e29",
    side: "#242633",
    panel: "#2e3040",
    accent: "#bd93f9",
    left: "#ff79c6",
    right: "#50fa7b",
  },
  {
    name: "Tokyo Night",
    bg: "#16161e",
    side: "#1a1b26",
    panel: "#24283b",
    accent: "#7aa2f7",
    left: "#bb9af7",
    right: "#7dcfff",
  },
  {
    name: "Catppuccin",
    bg: "#181825",
    side: "#1e1e2e",
    panel: "#2b2b40",
    accent: "#f5c2e7",
    left: "#cba6f7",
    right: "#f9e2af",
  },
  {
    name: "Nord",
    bg: "#202631",
    side: "#272e3b",
    panel: "#323b4c",
    accent: "#88c0d0",
    left: "#a3be8c",
    right: "#b48ead",
  },
  {
    name: "Matrix",
    bg: "#030b07",
    side: "#09140d",
    panel: "#0f2116",
    accent: "#4afa86",
    left: "#1acf65",
    right: "#c1ffad",
  },
  {
    name: "Gruvbox",
    bg: "#191916",
    side: "#22221f",
    panel: "#30302c",
    accent: "#fabd2f",
    left: "#fb4934",
    right: "#b8bb26",
  },
];
export const themeNames = palettes.map((p) =>
  p.name.toLowerCase().replaceAll(" ", "-"),
);
export const maxGlass = 70;
export const isHex = (s: unknown): s is string =>
  typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
export function palette(theme: number) {
  return palettes[theme] ?? palettes[0];
}
type Choice = Pick<Library, "theme" | "accent" | "glass">;
export function rawAccent(p: Choice) {
  return isHex(p.accent) ? p.accent : palette(p.theme).accent;
}
function rgb(hex: string) {
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}
function light(color: number[]) {
  const [r, g, b] = color.map((n) =>
    n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4,
  );
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
export function luminance(color: string) {
  return light(rgb(color));
}
function mix(color: number[], other: number[], weight: number) {
  return color.map((n, i) => Math.round(n * (1 - weight) + other[i] * weight));
}
function hex(color: number[]) {
  return "#" + color.map((n) => n.toString(16).padStart(2, "0")).join("");
}
// Preserve the exact chosen color for fills. Brighten only foreground details
// that would otherwise disappear against the dark panel.
export function accentText(p: Choice) {
  const color = rgb(rawAccent(p));
  const base = luminance(palette(p.theme).panel);
  for (let n = 0; n < 20; n++) {
    const candidate = mix(color, [255, 255, 255], n / 20);
    if ((light(candidate) + 0.05) / (base + 0.05) >= 4.5) return hex(candidate);
  }
  return "#ffffff";
}
export function themeStyle(p: Choice) {
  const preset = palette(p.theme);
  const raw = rawAccent(p);
  const accent = accentText(p);
  const glass = Math.max(0, Math.min(maxGlass, p.glass || 0));
  return {
    "--bg": preset.bg,
    "--side": preset.side,
    "--panel": preset.panel,
    "--line": "color-mix(in srgb, var(--panel), #ffffff 9%)",
    "--accent": accent,
    "--paint": raw,
    "--on-paint": luminance(raw) > 0.179 ? "#09090e" : "#ffffff",
    "--companion": preset.right,
    "--glass": glass + "%",
    "--haze": glass * 0.58 + "%",
  } as CSSProperties;
}
