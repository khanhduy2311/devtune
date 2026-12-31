import test from "node:test";
import assert from "node:assert/strict";
import {
  readPet,
  species,
  gear,
  slots,
  defaultLook,
  lookOf,
  changeLook,
  wear,
  bare,
  randomOutfit,
} from "../src/pet.ts";
import { roofPosition } from "../src/city.ts";
import { lead, guest, swap, furnish, rooms } from "../src/universe.ts";

test("all species can wear every accessory immediately, including after a reload", () => {
  assert.equal(new Set(species.map((s) => s.id)).size, 12);
  assert.equal(new Set(gear.map((g) => g.id)).size, 18);
  assert.equal(
    gear.some((g) => "after" in g),
    false,
  );
  for (const s of species) {
    const pet = readPet({ species: s.id });
    assert.equal(pet.seconds, 0);
    assert.equal(pet.species, s.id);
    assert.equal(lookOf(pet).name, s.nickname);
    for (const item of gear) {
      const look = wear({ ...lookOf(pet), ...bare }, item.id);
      const copy = readPet(JSON.parse(JSON.stringify(changeLook(pet, look))));
      assert.equal(lookOf(copy)[item.slot], item.id);
      assert.equal(wear(look, item.id)[item.slot], "none");
    }
  }
});
test("head, face and neck combine and can be replaced independently", () => {
  let look = defaultLook("fox");
  for (const item of ["crown", "shades", "scarf"]) look = wear(look, item);
  assert.deepEqual(look, {
    ...defaultLook("fox"),
    head: "crown",
    eyes: "shades",
    neck: "scarf",
  });
  assert.deepEqual(wear(look, "leaf"), { ...look, head: "leaf" });
  assert.deepEqual(wear(look, "shades"), { ...look, eyes: "none" });
  const mixed = randomOutfit(look);
  assert.equal(mixed.name, look.name);
  assert.equal(mixed.color, look.color);
  for (const { id } of slots) {
    assert.notEqual(mixed[id], look[id]);
    assert.ok(gear.some((g) => g.slot === id && g.id === mixed[id]));
  }
});
test("each pet keeps its nickname, color and outfit when switching, without changing display preferences", () => {
  const original = readPet({
    show: false,
    rooftop: true,
    motion: "gentle",
    size: "large",
    effects: false,
    sleep: false,
  });
  const first = changeLook(original, {
    name: "Meo",
    neck: "bell",
    color: "#d453ab",
  });
  const second = changeLook(lead(first, "penguin"), {
    name: "Băng",
    color: "#4444ff",
    eyes: "round",
    neck: "bowtie",
  });
  const pet = readPet(JSON.parse(JSON.stringify(second)));
  assert.equal(lookOf(pet).name, "Băng");
  assert.deepEqual(lookOf(pet, "cat"), lookOf(first));
  assert.equal(lookOf(pet, "rabbit").head, "none");
  assert.deepEqual(pet, second);
  assert.deepEqual(original.looks, {});
});
test("v1 cat migrates all six old items even if the old clock is at zero", () => {
  for (const g of gear.filter((g) =>
    ["phones", "leaf", "shades", "scarf", "mage", "crown"].includes(g.id),
  )) {
    const pet = readPet({
      name: " Bánh Mì ",
      coat: 3,
      item: g.id,
      show: false,
      seconds: 0,
    });
    assert.equal(pet.species, "cat");
    assert.equal(pet.show, false);
    assert.deepEqual(lookOf(pet), {
      ...bare,
      name: "Bánh Mì",
      color: "#ffb0c8",
      [g.slot]: g.id,
    });
    assert.deepEqual(readPet(pet), pet);
  }
  assert.equal(readPet({ seconds: 1250 }).seconds, 1250);
});
test("unexpected storage and imported values never introduce an unsafe color, unknown species or mismatched gear", () => {
  for (const unknown of [
    null,
    undefined,
    -1,
    [],
    {},
    { species: "toString", looks: null },
  ])
    assert.deepEqual(readPet(unknown), readPet(null));
  const pet = readPet({
    species: "dragon",
    size: 1234,
    looks: {
      fake: { name: "skip" },
      dragon: {
        name: "  ",
        color: "url(https://example.org)",
        head: "scarf",
        eyes: "leaf",
        neck: 17,
      },
      cat: {
        color: "#Ff00Cc",
        nickname: "other",
        head: "notfound",
        name: "A".repeat(60),
      },
    },
  });
  assert.deepEqual(lookOf(pet), defaultLook("dragon"));
  assert.equal(pet.size, "normal");
  assert.equal(lookOf(pet, "cat").name.length, 24);
  assert.equal(lookOf(pet, "cat").head, "phones");
  assert.equal(lookOf(pet, "cat").color, "#ff00cc");
  assert.ok(!("fake" in pet.looks));
  assert.equal(readPet({ seconds: Infinity }).seconds, 0);
});
test("the largest rooftop sprite stays on the canvas from phone to full-screen layouts", () => {
  for (const [w, h, small] of [
    [172, 109, true],
    [312, 112, true],
    [210, 100, false],
    [660, 121, false],
    [371, 780, false],
    [780, 400, false],
  ]) {
    const { cx, floorY, sprite } = roofPosition(
      w,
      h,
      small ? "compact" : "wide",
    );
    assert.ok(cx + (sprite * 1.22) / 2 <= w + 0.5);
    assert.ok(floorY - sprite * 1.22 * 0.9 >= 0);
  }
});

test("in the stacked video header the pet stays below the controls and beside the totals", () => {
  for (const [w, h] of [
    [180, 60],
    [216, 60],
    [310, 77],
    [420, 105],
  ]) {
    const { cx, floorY, sprite } = roofPosition(w, h, "stacked");
    const large = sprite * 1.22;
    // CSS pixels are mapped to canvas pixels at a scale of 1.65 on phones.
    assert.ok((floorY - large * 0.93) * 1.65 > 44);
    assert.ok((w - cx + large / 2) * 1.65 < 76);
    assert.ok(cx + large / 2 < w);
  }
});
test("the leader is always in the party and all room furniture survives editing", () => {
  const first = readPet({ name: "Mây", coat: 1, item: "mage" });
  assert.deepEqual(first.universe.members, ["cat", "fox", "axolotl"]);
  const second = guest(first, "dragon");
  assert.equal(guest(second, "duck"), second);
  assert.equal(guest(second, "cat"), second);
  const third = lead(swap(second, 0, 1), "rabbit");
  assert.deepEqual(third.universe.members, [
    "fox",
    "rabbit",
    "axolotl",
    "dragon",
  ]);
  assert.equal(lookOf(third, "cat").name, "Mây");
  let current = lead(third, "dragon");
  assert.deepEqual(current.universe.members, third.universe.members);
  for (const room of rooms) {
    current = furnish(
      { ...current, universe: { ...current.universe, room: room.id } },
      1,
      "lava",
    );
    assert.equal(current.universe.shelves[room.id][1], "lava");
  }
  const restored = readPet(JSON.parse(JSON.stringify(current)));
  assert.deepEqual(restored, current);
  for (const room of rooms)
    assert.equal(restored.universe.shelves[room.id][1], "lava");
  assert.equal(first.universe.shelves.loft[1], "computer");
});
test("putting an outfit on a companion leaves the main pet and room untouched", () => {
  const cat = readPet(null);
  const next = changeLook(cat, { head: "leaf", name: "Mận" }, "fox");
  assert.equal(next.species, "cat");
  assert.equal(lookOf(next, "fox").name, "Mận");
  assert.equal(lookOf(next, "fox").head, "leaf");
  assert.deepEqual(lookOf(cat), lookOf(next));
  assert.equal(next.universe, cat.universe);
});
test("invalid, duplicate and missing roommates and decorations are repaired on import", () => {
  const u = readPet({
    species: "frog",
    universe: {
      room: "__proto__",
      members: ["cat", "cat", "oops", "shiba", "fox", "dragon", "penguin"],
      shelves: { loft: ["radio", "constructor", false] },
    },
  }).universe;
  assert.deepEqual(u.members, ["frog", "shiba", "fox", "dragon"]);
  assert.equal(u.room, "loft");
  assert.deepEqual(u.shelves.loft, ["radio", "computer", "radio"]);
});
