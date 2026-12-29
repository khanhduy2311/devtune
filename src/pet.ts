export const coats = [
  {
    name: "Mơ",
    fur: "#ffc086",
    light: "#fff1d3",
    shade: "#cc744c",
    stripe: "#9b553e",
  },
  {
    name: "Tuyết",
    fur: "#eff1ff",
    light: "#ffffff",
    shade: "#adbce6",
    stripe: "#8999ce",
  },
  {
    name: "Khói",
    fur: "#7a759a",
    light: "#eee8ff",
    shade: "#544e74",
    stripe: "#413e5a",
  },
  {
    name: "Sakura",
    fur: "#ffb0c8",
    light: "#ffe8de",
    shade: "#e078a2",
    stripe: "#b35e87",
  },
] as const;
export const gear = [
  { id: "phones", name: "Tai nghe", after: 0 },
  { id: "scarf", name: "Khăn quàng", after: 0 },
  { id: "leaf", name: "Mầm non", after: 900 },
  { id: "shades", name: "Kính đen", after: 3600 },
  { id: "crown", name: "Vương miện", after: 10800 },
  { id: "mage", name: "Mũ phép", after: 28800 },
] as const;
export type Gear = (typeof gear)[number]["id"];
export type Pet = {
  seconds: number;
  name: string;
  coat: number;
  item: Gear;
  show: boolean;
};
export function readPet(raw: Partial<Pet> | null): Pet {
  const seconds =
    typeof raw?.seconds === "number" &&
    Number.isFinite(raw.seconds) &&
    raw.seconds >= 0
      ? Math.floor(raw.seconds)
      : 0;
  const coat = raw?.coat;
  return {
    name:
      typeof raw?.name === "string" && raw.name.trim()
        ? raw.name.trim().slice(0, 24)
        : "Mochi",
    coat:
      typeof coat === "number" && Number.isInteger(coat) && coats[coat]
        ? coat
        : 0,
    item:
      gear.find((g) => g.id === raw?.item && seconds >= g.after)?.id ??
      "phones",
    show: raw?.show !== false,
    seconds,
  };
}
export function milestone(seconds: number) {
  const next = gear.find((g) => g.after > seconds);
  const last = gear.findLast((g) => g.after <= seconds)?.after ?? 0;
  return { next, progress: next ? (seconds - last) / (next.after - last) : 1 };
}
export function petTime(time: number) {
  const seconds = Math.ceil(time);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  return [h && h + " giờ", m && m + " phút", !h && !m && seconds + " giây"]
    .filter(Boolean)
    .join(" ");
}

// A seek or a stall cannot turn changed media position into listening credit.
// Wall time alone is also insufficient if the audio element stops advancing.
type Sample = { position: number; now: number };
export function listened(prev: Sample | undefined, current: Sample) {
  if (!prev) return 0;
  const elapsed = (current.now - prev.now) / 1000;
  const moved = current.position - prev.position;
  if (
    !Number.isFinite(elapsed + moved) ||
    moved <= 0 ||
    elapsed <= 0 ||
    moved > elapsed + 0.35
  )
    return 0;
  return Math.min(moved, elapsed);
}
