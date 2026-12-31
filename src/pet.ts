import { readUniverse, type Universe } from "./universe.ts";
export const coats = [
  { name: "Mơ", color: "#ffc086" },
  { name: "Tuyết", color: "#eff1ff" },
  { name: "Khói", color: "#7a759a" },
  { name: "Sakura", color: "#ffb0c8" },
  { name: "Bạc hà", color: "#7de3bd" },
  { name: "Biển", color: "#7abfff" },
  { name: "Tử đinh hương", color: "#bb9bfc" },
  { name: "Mật ong", color: "#ffda68" },
] as const;

export const species = [
  { id: "cat", name: "Mèo", nickname: "Mochi", color: "#ffc086" },
  { id: "shiba", name: "Shiba", nickname: "Miso", color: "#f4a15b" },
  { id: "rabbit", name: "Thỏ", nickname: "Bông", color: "#eff1ff" },
  { id: "fox", name: "Cáo", nickname: "Maple", color: "#ff834b" },
  { id: "panda", name: "Gấu trúc", nickname: "Bamboo", color: "#f6f2eb" },
  { id: "frog", name: "Ếch", nickname: "Matcha", color: "#9ddb77" },
  { id: "penguin", name: "Cánh cụt", nickname: "Pingu", color: "#626ca3" },
  { id: "hamster", name: "Hamster", nickname: "Hạt Dẻ", color: "#eeb16f" },
  { id: "koala", name: "Koala", nickname: "Mây", color: "#a5b5cd" },
  { id: "duck", name: "Vịt", nickname: "Bắp", color: "#ffda68" },
  { id: "axolotl", name: "Axolotl", nickname: "Sakura", color: "#ffb0c8" },
  { id: "dragon", name: "Rồng", nickname: "Pixel", color: "#87dec0" },
] as const;
export type Species = (typeof species)[number]["id"];
export const slots = [
  { id: "head", name: "Trên đầu" },
  { id: "eyes", name: "Khuôn mặt" },
  { id: "neck", name: "Quanh cổ" },
] as const;
export type Slot = (typeof slots)[number]["id"];
export const gear = [
  { id: "phones", slot: "head", name: "Tai nghe" },
  { id: "crown", slot: "head", name: "Vương miện" },
  { id: "mage", slot: "head", name: "Mũ phép" },
  { id: "leaf", slot: "head", name: "Mầm non" },
  { id: "bow", slot: "head", name: "Nơ hồng" },
  { id: "cap", slot: "head", name: "Mũ lưỡi trai" },
  { id: "shades", slot: "eyes", name: "Kính đen" },
  { id: "round", slot: "eyes", name: "Kính tròn" },
  { id: "hearts", slot: "eyes", name: "Kính tim" },
  { id: "visor", slot: "eyes", name: "Kính neon" },
  { id: "pirate", slot: "eyes", name: "Bịt mắt" },
  { id: "stars", slot: "eyes", name: "Kính sao" },
  { id: "scarf", slot: "neck", name: "Khăn quàng" },
  { id: "bowtie", slot: "neck", name: "Nơ cổ" },
  { id: "bell", slot: "neck", name: "Chuông" },
  { id: "tie", slot: "neck", name: "Cà vạt" },
  { id: "bandana", slot: "neck", name: "Khăn tam giác" },
  { id: "camera", slot: "neck", name: "Máy ảnh" },
] as const satisfies readonly { id: string; slot: Slot; name: string }[];
export type Gear = (typeof gear)[number]["id"];
type Outfit = {
  [S in Slot]: Extract<(typeof gear)[number], { slot: S }>["id"] | "none";
};
export type Look = Outfit & { name: string; color: string };
export const bare = { head: "none", eyes: "none", neck: "none" } as const;
export const movements = [
  { id: "bounce", name: "Nhún nhảy" },
  { id: "gentle", name: "Nhẹ nhàng" },
  { id: "still", name: "Đứng yên" },
] as const;
export const sizes = [
  { id: "small", name: "Nhỏ", factor: 0.78 },
  { id: "normal", name: "Vừa", factor: 1 },
  { id: "large", name: "Lớn", factor: 1.22 },
] as const;
export type Pet = {
  universe: Universe;
  species: Species;
  looks: Partial<Record<Species, Look>>;
  show: boolean;
  rooftop: boolean;
  effects: boolean;
  sleep: boolean;
  motion: (typeof movements)[number]["id"];
  size: (typeof sizes)[number]["id"];
  // Keep the old counter for users restoring a v1 SQLite backup.
  seconds: number;
};
export const findSpecies = (kind: Species) =>
  species.find((s) => s.id === kind)!;
export function defaultLook(kind: Species): Look {
  const s = findSpecies(kind);
  return {
    ...bare,
    name: s.nickname,
    color: s.color,
    head: kind === "cat" ? "phones" : "none",
  };
}
export function lookOf(pet: Pet, kind = pet.species) {
  return pet.looks[kind] ?? defaultLook(kind);
}
export function changeLook(
  pet: Pet,
  change: Partial<Look>,
  kind: Species = pet.species,
): Pet {
  return {
    ...pet,
    looks: { ...pet.looks, [kind]: { ...lookOf(pet, kind), ...change } },
  };
}
export function wear(look: Look, item: Gear): Look {
  const { slot } = gear.find((g) => g.id === item)!;
  return { ...look, [slot]: look[slot] === item ? "none" : item };
}
export function randomOutfit(look: Look): Look {
  let next: Look = { ...look, ...bare };
  for (const slot of slots) {
    const choices = gear.filter(
      (g) => g.slot === slot.id && g.id !== look[slot.id],
    );
    next = wear(next, choices[Math.floor(Math.random() * choices.length)].id);
  }
  return next;
}
function record(data: unknown): data is Record<string, unknown> {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
function readLook(data: Record<string, unknown>, kind: Species): Look {
  const result = defaultLook(kind);
  if (typeof data.name === "string" && data.name.trim())
    result.name = Array.from(data.name.trim()).slice(0, 24).join("");
  if (typeof data.color === "string" && /^#[0-9a-f]{6}$/i.test(data.color))
    result.color = data.color.toLowerCase();
  for (const { id: slot } of slots) {
    const id = data[slot];
    if (id === "none" || gear.some((g) => g.slot === slot && g.id === id))
      Object.assign(result, { [slot]: id });
  }
  return result;
}
export function readPet(input: unknown): Pet {
  const raw = record(input) ? input : {};
  const looks: Pet["looks"] = {};
  if (record(raw.looks)) {
    for (const { id } of species) {
      const entry = raw.looks[id];
      if (record(entry)) looks[id] = readLook(entry, id);
    }
  } else if ("coat" in raw || "item" in raw || "name" in raw) {
    // The original cat stored one accessory, a numeric coat and a nickname.
    const index =
      typeof raw.coat === "number" && Number.isInteger(raw.coat) ? raw.coat : 0;
    const outfit = gear.find((g) => g.id === raw.item);
    const cat = readLook({ name: raw.name, color: coats[index]?.color }, "cat");
    looks.cat = outfit ? wear({ ...cat, ...bare }, outfit.id) : cat;
  }
  const kind = species.find((s) => s.id === raw.species)?.id ?? "cat";
  return {
    species: kind,
    universe: readUniverse(raw.universe, kind, species),
    looks,
    show: raw.show !== false,
    rooftop: raw.rooftop !== false,
    sleep: raw.sleep !== false,
    effects: raw.effects !== false,
    motion: movements.find((m) => m.id === raw.motion)?.id ?? "bounce",
    size: sizes.find((s) => s.id === raw.size)?.id ?? "normal",
    seconds:
      typeof raw.seconds === "number" &&
      Number.isSafeInteger(raw.seconds) &&
      raw.seconds > 0
        ? raw.seconds
        : 0,
  };
}
