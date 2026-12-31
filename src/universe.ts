import type { Pet, Species } from "./pet.ts";

export const objects = {
  leaf: "Chậu cây",
  computer: "Máy tính",
  radio: "Radio",
  aquarium: "Bể cá",
  lamp: "Đèn nấm",
  books: "Sách",
  cake: "Bánh kem",
  tulips: "Hoa tulip",
  console: "Máy game",
  cat: "Mèo vàng",
  lava: "Đèn lava",
  vinyl: "Đĩa than",
  none: "Để trống",
};
export type Decoration = keyof typeof objects;
export const places = ["Kệ trái", "Kệ giữa", "Kệ phải"] as const;
export type Shelf = [Decoration, Decoration, Decoration];
export const rooms = [
  { id: "loft", title: "Gác mái", shelf: ["leaf", "computer", "radio"] },
  { id: "garden", title: "Vườn anh đào", shelf: ["tulips", "cat", "cake"] },
  { id: "sea", title: "Nhà bên biển", shelf: ["aquarium", "vinyl", "leaf"] },
  { id: "arcade", title: "Arcade", shelf: ["lava", "console", "lamp"] },
] as const satisfies readonly {
  id: string;
  title: string;
  shelf: readonly Decoration[];
}[];
export type Room = (typeof rooms)[number]["id"];
export const capacity = 4;
export type Universe = {
  room: Room;
  members: Species[];
  shelves: Record<Room, Shelf>;
};
function object(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}
export function readUniverse(
  input: unknown,
  primary: Species,
  all: readonly { id: Species }[],
): Universe {
  const value = object(input);
  const members: Species[] = [];
  const add = (v: unknown) => {
    const s = all.find((p) => p.id === v);
    if (s && !members.includes(s.id) && members.length < capacity)
      members.push(s.id);
  };
  if (Array.isArray(value.members)) value.members.slice(0, 12).forEach(add);
  if (!members.length)
    [primary, "fox", "axolotl", "shiba"].forEach((v) => {
      if (members.length < 3) add(v);
    });
  if (!members.includes(primary)) members[0] = primary;
  const shelves = {} as Universe["shelves"];
  for (const { id, shelf } of rooms) {
    const raw = object(value.shelves)[id];
    shelves[id] = shelf.map((fallback, i) => {
      const item = Array.isArray(raw) ? raw[i] : undefined;
      return typeof item === "string" && Object.hasOwn(objects, item)
        ? (item as Decoration)
        : fallback;
    }) as Shelf;
  }
  return {
    members,
    room: rooms.find((r) => r.id === value.room)?.id ?? "loft",
    shelves,
  };
}
export function lead(pet: Pet, kind: Species): Pet {
  const u = pet.universe;
  const members = u.members.includes(kind)
    ? u.members
    : u.members.map((v) => (v === pet.species ? kind : v));
  return { ...pet, species: kind, universe: { ...u, members } };
}
export function guest(pet: Pet, kind: Species): Pet {
  const u = pet.universe;
  if (
    kind === pet.species ||
    (u.members.length >= capacity && !u.members.includes(kind))
  )
    return pet;
  const members = u.members.includes(kind)
    ? u.members.filter((v) => v !== kind)
    : [...u.members, kind];
  return { ...pet, universe: { ...u, members } };
}
export function swap(pet: Pet, from: number, to: number): Pet {
  const members = pet.universe.members.slice();
  if (!members[from] || !members[to] || from === to) return pet;
  [members[from], members[to]] = [members[to], members[from]];
  return { ...pet, universe: { ...pet.universe, members } };
}
export function furnish(pet: Pet, slot: number, item: Decoration): Pet {
  const { room, shelves } = pet.universe;
  if (slot < 0 || slot >= places.length || !Number.isInteger(slot)) return pet;
  const shelf = [...shelves[room]] as Shelf;
  shelf[slot] = item;
  return {
    ...pet,
    universe: { ...pet.universe, shelves: { ...shelves, [room]: shelf } },
  };
}
