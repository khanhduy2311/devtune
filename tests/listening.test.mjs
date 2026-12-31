import test from "node:test";
import assert from "node:assert/strict";
import {
  measure,
  credit,
  readJournal,
  mergeJournal,
  report,
  activityIndex,
  shiftDay,
  dayKey,
  formatListening,
  anonymous,
} from "../src/listening.ts";

const point = (now, pos, extra = {}) => ({
  id: "demo-0",
  token: 2,
  round: 1,
  playing: true,
  now,
  pos,
  duration: 180,
  ...extra,
});
test("a listen uses advancing media time, qualifies once, and survives pauses and buffering", () => {
  let counter;
  function update(now, pos, playing = true) {
    const { next, ms, plays } = measure(counter, point(now, pos, { playing }));
    counter = next;
    return [ms, plays];
  }
  assert.deepEqual(update(0, 0), [0, 0]);
  assert.deepEqual(update(4000, 4), [4000, 0]);
  assert.deepEqual(update(6500, 4), [0, 0]);
  assert.deepEqual(update(6600, 4.1, false), [100, 0]);
  assert.deepEqual(update(14600, 4.1), [0, 0]);
  assert.deepEqual(update(14800, 72), [0, 0]);
  assert.deepEqual(update(14900, 3), [0, 0]);
  assert.deepEqual(update(20800, 8.9), [5900, 1]);
  assert.deepEqual(update(22800, 10.9), [2000, 0]);
  assert.equal(counter.listened, 12000);
});
test("short tracks, repeated slots, explicit restarts and new songs have separate thresholds", () => {
  let counter;
  const run = (n, t, patch = {}) => {
    const { next, plays } = measure(
      counter,
      point(n, t, { duration: 8, ...patch }),
    );
    counter = next;
    return plays;
  };
  assert.equal(run(0, 0), 0);
  assert.equal(run(3999, 3.999), 0);
  assert.equal(run(4000, 4), 1);
  assert.equal(run(8000, 0, { round: 2 }), 0);
  assert.equal(run(12000, 4, { round: 2 }), 1);
  assert.equal(run(13000, 0, { token: 3 }), 0);
  assert.equal(run(17000, 4, { token: 3 }), 1);
  assert.equal(run(18000, 0, { id: "file-1", token: 3 }), 0);
  assert.equal(run(22000, 4, { id: "file-1", token: 3 }), 1);
});
test("accelerated playback uses wall time and a background tab can contribute a delayed sample", () => {
  const start = measure(undefined, point(0, 0)).next;
  const result = measure(start, point(45000, 90, { rate: 2 }));
  assert.deepEqual([result.ms, result.plays], [45000, 1]);
  assert.equal(measure(start, point(5000, 3)).ms, 3000);
  assert.equal(measure(start, point(0, 2)).ms, 0);
  assert.equal(measure(start, point(300, Number.NaN)).ms, 0);
});
test("journal splits at local midnight, including leap days and the year boundary", () => {
  const data = {};
  credit(data, "demo-0", new Date(2024, 2, 1, 0, 0, 2).getTime(), 6000, 1);
  assert.deepEqual(data, {
    "2024-02-29": { "demo-0": [4000, 0] },
    "2024-03-01": { "demo-0": [2000, 1] },
  });
  assert.equal(dayKey(new Date(2026, 0, 1)), "2026-01-01");
  assert.equal(shiftDay("2026-01-01", -1), "2025-12-31");
  const midnight = {};
  credit(midnight, "demo-0", new Date(2026, 0, 1).getTime(), 1000, 1);
  assert.deepEqual(midnight, { "2025-12-31": { "demo-0": [1000, 1] } });
});
test("journal validation keeps only valid local days within the last year and anonymous or known ID formats", () => {
  const today = "2026-12-31";
  const counts = { "demo-0": [100, 0] };
  const safe = readJournal(
    {
      "2025-12-31": counts,
      "2026-01-01": counts,
      "2026-02-30": counts,
      "2027-01-01": counts,
      "2026-01-03": false,
      [today]: {
        [anonymous]: [300, 1],
        "file-a1-2": [12, 0],
        "yt-abcde-12345": [30, 1],
        name: [1, 1],
        "demo-1": [-20, 2],
        "demo-2": [42, 0.5],
        "demo-3": [1, NaN],
        "demo-4": [1, 2, 3],
        constructor: [3, 2],
      },
    },
    today,
  );
  assert.deepEqual(safe, {
    "2026-01-01": counts,
    [today]: { _: [300, 1], "file-a1-2": [12, 0], "yt-abcde-12345": [30, 1] },
  });
  assert.deepEqual(readJournal(false), {});
});
test("a merged tab delta does not mutate the base journal or double-count a previous render", () => {
  const b = { "2026-01-01": { "demo-1": [5000, 0] } };
  const delta = { "2026-01-01": { "demo-1": [6000, 1], "demo-3": [2000, 0] } };
  const merged = mergeJournal(b, delta);
  assert.deepEqual(merged["2026-01-01"], {
    "demo-1": [11000, 1],
    "demo-3": [2000, 0],
  });
  assert.equal(b["2026-01-01"]["demo-1"][0], 5000);
  assert.deepEqual(mergeJournal(b, delta), merged);
});
test("rankings count each track once, group artists, hide transient or deleted tracks and include total time", () => {
  const tracks = {
    "demo-1": {
      id: "demo-1",
      title: "One",
      filename: "one",
      author: "Studio · Focus",
    },
    "demo-2": {
      id: "demo-2",
      title: "Two",
      filename: "two",
      author: "Studio · Jazz",
    },
    "yt-test": {
      id: "yt-test",
      title: "Transient",
      author: "Some channel",
      session: true,
    },
  };
  const data = {
    "2026-12-21": { "demo-1": [90000, 3] },
    "2026-12-28": { "demo-1": [10000, 1] },
    "2026-12-29": { "demo-1": [15000, 1], "yt-test": [3000, 0] },
    "2026-12-30": {
      "demo-2": [34000, 2],
      _: [12000, 1],
      "file-lost": [5000, 0],
    },
  };
  const result = report(data, tracks, ["demo-1", "file-lost"], "2026-12-31", 7);
  assert.equal(result.days.length, 7);
  assert.equal(result.days[0].day, "2026-12-25");
  assert.equal(result.ms, 79000);
  assert.equal(result.plays, 5);
  assert.equal(result.streak, 3);
  assert.equal(result.active, 3);
  assert.equal(result.favorites, 1);
  assert.equal(result.likedTime, 25000);
  assert.deepEqual(
    result.songs.map((r) => r.track.id),
    ["demo-2", "demo-1"],
  );
  assert.deepEqual(result.artists, [
    { name: "Studio", ms: 59000, listens: 4, count: 2 },
  ]);
  assert.equal(report(data, tracks, [], "2027-01-01", 365).streak, 0);
  assert.equal(
    activityIndex(data, "2026-12-25", "2026-12-31").get("demo-1").last,
    "2026-12-29",
  );
  assert.equal(formatListening(3730000), "1 giờ 02 phút");
  assert.equal(formatListening(500), "<1 giây");
});
