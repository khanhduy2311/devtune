import { wallpapers, waveStyles, type Library } from "../model.ts";
import { isHex, maxGlass, palettes } from "../theme.ts";
import { lookOf, readPet, type Pet } from "../pet.ts";
import { readScene, type Scene } from "./board.ts";
import { readMix, silent, type Mix } from "./mix.ts";
import { defaults, readTimer, type Options } from "./timer.ts";

type Style = Pick<
  Library,
  "theme" | "accent" | "glass" | "animated" | "wallpaper" | "waveStyle" | "mono"
>;
type Companion = Omit<Pet, "seconds" | "universe">;
export type WorkspacePreset = {
  name: string;
  scene: Scene;
  flow: boolean;
  settings: Options;
  mix: Mix;
  active: boolean;
  style: Partial<Style>;
  pet?: Companion;
  view?: string;
};
export const maxPresets = 32;
export const nameSize = 36;
export function presetName(value: string) {
  return value.trim().normalize("NFC").replace(/\s+/g, " ");
}
export const alias = (name: string) => presetName(name).toLowerCase();
export function getStyle(s: Partial<Style>): Style {
  return {
    theme:
      typeof s.theme === "number" &&
      Number.isInteger(s.theme) &&
      palettes[s.theme]
        ? s.theme
        : 0,
    accent: isHex(s.accent) ? s.accent : "",
    glass:
      typeof s.glass === "number" && Number.isFinite(s.glass)
        ? Math.round(Math.min(maxGlass, Math.max(0, s.glass)))
        : 0,
    animated: s.animated !== false,
    mono: s.mono !== false,
    wallpaper:
      s.wallpaper && wallpapers.includes(s.wallpaper) ? s.wallpaper : "neon",
    waveStyle:
      s.waveStyle && waveStyles.includes(s.waveStyle) ? s.waveStyle : "bars",
  };
}
export function getCompanion(pet: Pet): Companion {
  const { species, show, rooftop, effects, sleep, motion, size } = pet;
  return {
    species,
    show,
    rooftop,
    effects,
    sleep,
    motion,
    size,
    looks: { [species]: lookOf(pet) },
  };
}
export function applyCompanion(current: Pet, pet: Companion): Pet {
  return { ...current, ...pet, looks: { ...current.looks, ...pet.looks } };
}
function template(
  mode: string,
  name: string,
  scene: Scene,
  theme: number,
  work: number,
  mix: Partial<Mix>,
  flow = false,
) {
  return {
    mode,
    name,
    scene,
    flow,
    settings: { ...defaults, work, short: work >= 45 ? 10 : 5 },
    mix: { ...silent, ...mix },
    active: true,
    style: { theme, accent: "", glass: 18 },
  } satisfies WorkspacePreset & { mode: string };
}
export const templates = [
  template("coding", "Deep Coding", "city", 7, 50, { rain: 42, keyboard: 13 }),
  template("night", "Late Night", "rain", 6, 45, { rain: 55, fire: 16 }),
  template("study", "Study Mode", "studio", 0, 25, { fire: 28, cafe: 14 }),
  template("coffee", "Coffee Shop", "day", 11, 40, { cafe: 51, keyboard: 9 }),
  template("zen", "Zen", "dawn", 1, 25, { ocean: 48 }, true),
  template(
    "sleep",
    "Sleep",
    "rain",
    9,
    20,
    { rain: 18, ocean: 28, master: 44 },
    true,
  ),
];
export function templateByName(name: string) {
  const key = alias(name);
  return templates.find((t) => t.mode === key || alias(t.name) === key);
}
export function readPresets(raw: unknown): WorkspacePreset[] {
  if (!Array.isArray(raw)) return [];
  const saved: WorkspacePreset[] = [];
  const names = new Set<string>();
  for (const v of raw) {
    if (
      !v ||
      typeof v.name !== "string" ||
      typeof v.view !== "string" ||
      !v.style ||
      !v.pet
    )
      continue;
    const name = presetName(v.name);
    if (
      !name ||
      name.length > nameSize ||
      templateByName(name) ||
      names.has(alias(name))
    )
      continue;
    names.add(alias(name));
    saved.push({
      name,
      scene: readScene(v.scene),
      flow: v.flow === true,
      settings: readTimer({ settings: v.settings }).settings,
      mix: readMix(v.mix),
      active: v.active === true,
      style: getStyle(v.style),
      pet: getCompanion(readPet(v.pet)),
      view: v.view.slice(0, 180),
    });
    if (saved.length === maxPresets) break;
  }
  return saved;
}
export function viewTitle(l: Pick<Library, "lists">, id: string) {
  if (id === "library") return "Thư viện";
  if (id === "likes") return "Yêu thích";
  if (id === "history") return "Nghe gần đây";
  return l.lists.find((p) => p.id === id)?.name;
}
