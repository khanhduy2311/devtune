import { test } from "node:test";
import assert from "node:assert/strict";
import { playlistTime } from "../src/model.ts";
import { readVideoInfo } from "../src/youtube.ts";

test("Playlist clock keeps exact seconds and counts repeat totals separately", () => {
  const t = playlistTime([
    { duration: 19, plays: 2 },
    { duration: 1344, plays: 1 },
  ]);
  assert.equal(clock(t.total), "22:43");
  assert.equal(clock(t.withRepeats), "23:02");
  assert.equal(
    clock(playlistTime([{ duration: 3601, plays: 99 }]).withRepeats),
    "99:01:39",
  );
  assert.deepEqual(playlistTime([]), {
    total: 0,
    withRepeats: 0,
    live: 0,
    pending: 0,
    missing: 0,
  });
});
test("Live, missing and pending tracks are not treated as known durations", () => {
  assert.deepEqual(
    playlistTime([
      { duration: 100, timing: "live", plays: 1 },
      { duration: 0, timing: "unavailable", plays: 1 },
      { duration: 0, plays: 3 },
      { duration: 19, plays: 4 },
    ]),
    { total: 19, withRepeats: 76, live: 1, pending: 1, missing: 1 },
  );
});
test("Cue metadata must match the requested video and ignore live elapsed time", () => {
  const player = {
    getDuration: () => 1344.08,
    getVideoData: () => ({ video_id: "a", title: "Test", author: "Demo" }),
  };
  assert.equal(readVideoInfo(player, "b"), undefined);
  assert.equal(readVideoInfo(player, "a").duration, 1344);
  assert.equal(
    readVideoInfo(
      { ...player, getVideoData: () => ({ video_id: "a", isLive: true }) },
      "a",
    ).duration,
    0,
  );
});
import { profileAt, seedOf } from "../src/wave.ts";

test("Wave profiles interpolate local peaks and remain stable for each YouTube ID", () => {
  assert.equal(profileAt([0, 100], 0, 0.25), 0.5);
  assert.equal(profileAt([0, 100], 0, 2), 1);
  const seed = seedOf("abc");
  assert.notEqual(seed, seedOf("def"));
  for (let i = 0; i <= 512; i++) {
    const y = profileAt(undefined, seed, i / 512);
    assert.ok(Number.isFinite(y) && y >= 0 && y <= 1);
    assert.equal(y, profileAt(undefined, seedOf("abc"), i / 512));
  }
});
import {
  afterEnd,
  nextAvailable,
  readVideos,
  shuffle,
  clock,
  norm,
  getIds,
  reorder,
} from "../src/model.ts";

test("Unavailable videos skip forward or wrap once, with an exhausted queue stopping", () => {
  const queue = ["a", "b", "c", "deleted"];
  const tracks = { a: {}, b: {}, c: {} };
  const next = (id, repeat, ...bad) =>
    nextAvailable(queue, id, repeat, new Set(bad), tracks);
  assert.equal(next("a", true, "a", "b"), "c");
  assert.equal(next("c", true, "c"), "a");
  assert.equal(next("c", false, "c"), undefined);
  assert.equal(next("b", true, "a", "b", "c"), undefined);
  assert.equal(next("gone", true, "a"), "b");
  assert.equal(nextAvailable(["a"], "a", true, new Set(), tracks), undefined);
  assert.equal(nextAvailable([], "a", true, new Set(), tracks), undefined);
});
test("Moving a track saves the visible order without changing another collection", () => {
  const ids = ["c", "b", "a"];
  const library = {
    tracks: { a: { title: "Alice" }, b: { title: "Bao" }, c: { title: "Chi" } },
    lists: [
      { id: "playlist", ids },
      { id: "other", ids },
    ],
    likes: ids,
    history: ids,
  };
  for (const view of ["playlist", "likes", "library"]) {
    const before = { ...library, view };
    assert.equal(reorder(before, ids, 0, -1), null);
    assert.equal(reorder(before, ids, 2, 1), null);
    const after = { ...before, ...reorder(before, ids, 1, -1) };
    assert.deepEqual(getIds(after, view), ["b", "c", "a"]);
    assert.deepEqual(getIds(after, "other"), ["c", "b", "a"]);
    const sorted = { ...before, ...reorder(before, ["a", "b", "c"], 1, 1) };
    assert.deepEqual(getIds(sorted, view), ["a", "c", "b"]);
    assert.deepEqual(getIds(before, view), ["c", "b", "a"]);
  }
  assert.equal(reorder({ ...library, view: "history" }, ids, 1, 1), null);
});

test("Video URL formats, batches, duplicate and invalid links", () => {
  const a = "abcdefghijk",
    b = "x2gfa_782-s";
  const { ids, invalid, duplicates } = readVideos(
    "https://youtu.be/" +
      a +
      "?t=10\nhttps://music.youtube.com/watch?list=xyz&v=" +
      b +
      " youtube.com/shorts/" +
      a +
      ";https://m.youtube.com/live/" +
      b +
      ",www.youtube-nocookie.com/embed/" +
      a +
      " https://evil.youtube.com/watch?v=" +
      b +
      " https://www.youtube.com/playlist?list=abc youtu.be/short",
  );
  assert.deepEqual(ids, [a, b]);
  assert.equal(invalid, 3);
  assert.equal(duplicates, 3);
});
test("Finish exactly N plays before continuing, looping, or stopping", () => {
  for (const count of [1, 2, 3, 99]) {
    let round = 1;
    while (afterEnd(round, count, true, false) === "again") round++;
    assert.equal(round, count);
    assert.equal(afterEnd(round, count, true, true), "next");
    assert.equal(afterEnd(round, count, true, false), "stop");
    assert.equal(afterEnd(round, count, false, false), "next");
  }
  assert.equal(afterEnd(5, 2, false, false), "next");
});
test("Shuffle does not duplicate or lose the current song", () => {
  const ids = ["x", "y", "z"];
  const order = shuffle(ids, "y");
  assert.equal(order[0], "y");
  assert.deepEqual(order.sort(), ids);
});
test("Vietnamese search and timestamps", () => {
  assert.equal(norm("Đêm MƯA"), "dem mua");
  assert.equal(clock(3613), "1:00:13");
  assert.equal(clock(239), "3:59");
});
