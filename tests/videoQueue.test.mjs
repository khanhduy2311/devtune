import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { videoQueue, sameVideos, acceptedVideos } from "../src/videoQueue.ts";

const tracks = {
  a: { video: "one", plays: 2 },
  b: { video: "two", plays: 1 },
  c: { video: "three", plays: 3 },
  file: { localFile: true, plays: 1 },
};
const playback = { queue: ["a", "b", "c"], current: "a", round: 1, loop: true };
const prepare = (overrides = {}, data = tracks) =>
  videoQueue({ ...playback, ...overrides }, data);
const ids = (queue) => queue.slots.map((slot) => slot.id);

test("The test album is sent as one ordered YouTube playlist even when starting midway", () => {
  const { tracks: album } = JSON.parse(
    readFileSync(new URL("../src/test-playlist.json", import.meta.url)),
  );
  const queue = album.map((t) => t.id);
  const list = prepare(
    { queue, current: queue[4] },
    Object.fromEntries(album.map((t) => [t.id, t])),
  );
  assert.equal(list.index, 4);
  assert.equal(list.loop, true);
  assert.deepEqual(
    list.slots.map((s) => s.video),
    album.map((t) => t.video),
  );
});

test("Every listening round gets a distinct native index, including the 99th", () => {
  const list = prepare({ current: "c", round: 2 });
  assert.deepEqual(ids(list), ["a", "a", "b", "c", "c", "c"]);
  assert.equal(list.index, 4);
  assert.deepEqual(list.slots[list.index], {
    id: "c",
    video: "three",
    round: 2,
  });
  assert.deepEqual(
    list.slots.map((s) => s.round),
    [1, 2, 1, 1, 2, 3],
  );
  const many = prepare(
    { queue: ["a"], round: 99 },
    { a: { video: "one", plays: 99 } },
  );
  assert.equal(many.slots.length, 99);
  assert.equal(many.index, 98);
  assert.equal(prepare({ round: 4 }).index, 1);
});

test("Focus uses its own repetitions and stops after the last song", () => {
  const focus = { plan: { plays: { a: 1, b: 2, c: 1 } } };
  const list = prepare({ focus, current: "b", round: 2 });
  assert.deepEqual(ids(list), ["a", "b", "b", "c"]);
  assert.equal(list.index, 2);
  assert.equal(list.loop, false);
});

test("Reordering and changing repeat counts rebuild the right list without reloading for metadata or a loop toggle", () => {
  const list = prepare();
  const ordered = prepare({ queue: ["c", "a", "b"] });
  assert.equal(ordered.index, 3);
  assert.equal(sameVideos(list, ordered), false);
  assert.equal(sameVideos(list, prepare({ round: 2 })), false);
  assert.equal(
    sameVideos(list, prepare({}, { ...tracks, b: { ...tracks.b, plays: 2 } })),
    false,
  );
  assert.equal(
    sameVideos(
      list,
      prepare({}, { ...tracks, b: { ...tracks.b, title: "Updated" } }),
    ),
    true,
  );
  const once = prepare({ loop: false });
  assert.equal(sameVideos(list, once), true);
  assert.equal(once.loop, false);
});

test("A file ends the native sequence, including across the repeat boundary", () => {
  const queue = ["a", "file", "b", "c"];
  assert.deepEqual(ids(prepare({ queue })), ["a", "a"]);
  const list = prepare({ queue, current: "c" });
  assert.deepEqual(ids(list), ["b", "c", "c", "c", "a", "a"]);
  assert.equal(list.index, 1);
  assert.equal(list.loop, false);
  assert.deepEqual(ids(prepare({ queue, current: "c", loop: false })), [
    "b",
    "c",
    "c",
    "c",
  ]);
  assert.equal(prepare({ queue, current: "file" }), undefined);
  assert.equal(prepare({ current: "missing" }), undefined);
});

test("Skipped YouTube entries do not shift titles or repeat counters", () => {
  const list = prepare({ current: "c", round: 2 });
  const filtered = acceptedVideos(list, [
    "one",
    "one",
    "three",
    "three",
    "three",
  ]);
  assert.equal(filtered.index, 3);
  assert.equal(filtered.slots[2].id, "c");
  assert.equal(filtered.slots[3].round, 2);
  assert.equal(acceptedVideos(list, ["one", "one", "two"]).index, -1);
  assert.equal(acceptedVideos(list, ["other"]), list);
  assert.equal(acceptedVideos(list, []), list);
});

test("Removing the current song from the list does not add it back to the loop", () => {
  const list = prepare({ queue: ["b", "c"], current: "a", round: 2 });
  assert.equal(list.loop, false);
  assert.equal(list.slots[list.index + 1].id, "b");
  assert.equal(prepare({ queue: [] }).loop, false);
});
