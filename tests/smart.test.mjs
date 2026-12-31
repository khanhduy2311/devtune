import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultRule,
  readRule,
  matcher,
  labels,
  parseTime,
  timeField,
  refreshLists,
  describeRule,
  topMix,
} from "../src/smart.ts";
import { report } from "../src/listening.ts";
import { getIds, reorder } from "../src/model.ts";
import {
  persistentLibrary,
  retainSavedTracks,
} from "../src/account/library.ts";

const today = "2026-12-31";
const songs = [
  {
    id: "demo-0",
    title: "Đêm khuya",
    author: "Open Lo-Fi · Study",
    filename: "demo.ogg",
    duration: 116,
  },
  {
    id: "file-1",
    title: "Lá vàng",
    author: "Nhạc trên máy",
    localFile: true,
    genre: "Jazz",
    mood: "Thư giãn",
    duration: 245,
  },
  {
    id: "yt-0123456789a",
    title: "Năng lượng",
    author: "Studio EDM",
    video: "0123456789a",
    duration: 205,
  },
  {
    id: "yt-0123456789b",
    title: "Unmeasured",
    author: "Channel",
    video: "0123456789b",
    duration: 0,
  },
  {
    id: "yt-0123456789c",
    title: "Live",
    author: "Channel",
    video: "0123456789c",
    duration: 10,
    timing: "live",
  },
  {
    id: "yt-0123456789d",
    title: "Preview",
    author: "Channel",
    video: "0123456789d",
    duration: 150,
    session: true,
  },
];
const [a, b, c, d, e, f] = songs.map((t) => t.id);
const data = {
  "2026-12-30": { [a]: [125000, 1], [b]: [30000, 2] },
  "2026-12-25": { [b]: [43000, 1] },
  "2026-12-24": { [c]: [90000, 3] },
};
function fixture() {
  return {
    tracks: Object.fromEntries(songs.map((t) => [t.id, { ...t }])),
    lists: [
      {
        id: "quiet",
        name: "Quiet",
        cover: 3,
        smart: { ...defaultRule, history: "quiet" },
        ids: [],
      },
      { id: "work", name: "Work", cover: 1, ids: [c, b] },
    ],
    likes: [a, b, c],
    history: [a, c, f],
    view: "quiet",
  };
}
const matches = matcher(fixture(), data, today);
const filter = (overrides) => matches({ ...defaultRule, ...overrides });
test("rules combine multiple conditions, ignore accents and exclude temporary YouTube previews", () => {
  assert.deepEqual(filter({}), [e, d, c, b, a]);
  assert.deepEqual(filter({ query: "lo-fi dem" }), [a]);
  assert.deepEqual(
    filter({
      liked: true,
      genre: "Lo-fi",
      mood: "Tập trung",
      source: "demo",
      max: 116,
    }),
    [a],
  );
  assert.deepEqual(filter({ mood: "Thư giãn", source: "local", min: 245 }), [
    b,
  ]);
  assert.deepEqual(
    filter({ source: "youtube", liked: true, query: "luong nang" }),
    [c],
  );
  assert.deepEqual(filter({ source: "youtube", max: 600 }), [c]);
  assert.deepEqual(filter({ genre: "EDM", mood: "Năng lượng", min: 206 }), []);
  assert.deepEqual(filter({ genre: "Jazz", mood: "Tập trung" }), []);
});
test("manually chosen genre and mood independently take precedence over title hints", () => {
  assert.deepEqual(labels(songs[2]), { genre: "EDM", mood: "Năng lượng" });
  assert.deepEqual(labels({ ...songs[2], genre: "Indie" }), {
    genre: "Indie",
    mood: "Năng lượng",
  });
  assert.deepEqual(labels({ ...songs[2], genre: "Khác", mood: "Dễ ngủ" }), {
    genre: "Khác",
    mood: "Dễ ngủ",
  });
  assert.deepEqual(labels(songs[3]), { genre: "", mood: "" });
});
test("calendar week and listen count are distinct from the local recent list", () => {
  assert.deepEqual(filter({ history: "recent" }), [c, a]);
  assert.deepEqual(filter({ history: "fresh" }), [e, d, b]);
  assert.deepEqual(filter({ history: "week" }), [b, a]);
  assert.deepEqual(filter({ history: "quiet" }), [e, d, c]);
  assert.deepEqual(filter({ history: "often" }), [c, b]);
  assert.deepEqual(filter({ sort: "latest", limit: 3 }), [a, b, c]);
  assert.deepEqual(filter({ sort: "most", limit: 2 }), [a, c]);
  assert.deepEqual(filter({ sort: "least", limit: 2 }), [e, d]);
  const week = matcher(fixture(), { "2026-12-25": { [b]: [1000, 0] } }, today);
  assert.deepEqual(week({ ...defaultRule, history: "week" }), [b]);
  assert.deepEqual(
    matcher(fixture(), data, "2027-01-08")({ ...defaultRule, history: "week" }),
    [],
  );
});
test("duration filters and sorted limits exclude missing and live durations when a bound is set", () => {
  assert.deepEqual(filter({ min: 116, max: 245, sort: "short" }), [a, c, b]);
  assert.deepEqual(filter({ max: 245, sort: "long", limit: 2 }), [b, c]);
  assert.deepEqual(filter({ sort: "long" }).slice(0, 3), [b, c, a]);
  assert.deepEqual(filter({ sort: "short" }).slice(0, 3), [a, c, b]);
  assert.deepEqual(filter({ min: 245, max: 245 }), [b]);
  assert.equal(timeField(239), "3:59");
  assert.equal(parseTime("3:59"), 239);
  assert.equal(parseTime("3,5"), 210);
  assert.equal(parseTime(" 4 "), 240);
  assert.equal(parseTime(""), 0);
  for (const v of ["1:60", "-3", "22:4", "20s", "1e12", "bad"])
    assert.ok(Number.isNaN(parseTime(v)));
});
test("analytics can be saved as a live top mix using the selected period, favorites and the same tie breakers", () => {
  const library = fixture();
  library.likes = [a, c];
  const journal = {
    ...data,
    "2026-12-27": { [b]: [52000, 1], [c]: [125000, 1] },
    "2026-10-02": { [c]: [600000, 10] },
  };
  const query = matcher(library, journal, today);
  for (const n of [365, 7, 30]) {
    const summary = report(journal, library.tracks, library.likes, today, n);
    for (const liked of [true, false]) {
      const { smart } = topMix(n, liked);
      assert.equal(smart.limit, 25);
      assert.deepEqual(readRule(smart), smart);
      const expected = summary.songs
        .map(({ track }) => track.id)
        .filter((id) => !liked || library.likes.includes(id));
      assert.deepEqual(query(smart), expected);
    }
  }
  assert.deepEqual(query(topMix(7, false).smart), [b, a, c]);
  assert.deepEqual(query(topMix(365, false).smart), [c, b, a]);
});
test("malformed serialized rules are refused and unknown properties are never retained", () => {
  assert.equal(readRule(null), undefined);
  for (const item of [
    { liked: 1 },
    { query: "x".repeat(101) },
    { genre: "metal" },
    { mood: null },
    { source: "constructor" },
    { sort: "__proto__" },
    { history: "toString" },
    { min: 2, max: 1 },
    { max: 86401 },
    { limit: 0.5 },
    { limit: 501 },
    { limit: -1 },
  ])
    assert.equal(readRule({ ...defaultRule, ...item }), undefined);
  assert.deepEqual(
    readRule({ ...defaultRule, query: "  ", access: "ignored" }),
    defaultRule,
  );
  assert.equal(
    describeRule({
      ...defaultRule,
      genre: "Rap",
      liked: true,
      max: 120,
      limit: 3,
    }),
    "Yêu thích · Rap · ≤ 2:00 · Tối đa 3 bài",
  );
});
test("the dynamic view reacts without mutating manual lists, saving history results or retaining private previews", () => {
  const l = fixture(),
    next = refreshLists(l, data, today);
  assert.deepEqual(getIds(next, "quiet"), [e, d, c]);
  assert.equal(next.lists[1], l.lists[1]);
  assert.equal(refreshLists(next, data, today), next);
  assert.equal(reorder(next, getIds(next, "quiet"), 0, 1), null);
  const saved = persistentLibrary(next);
  assert.equal(saved.tracks[f], undefined);
  assert.deepEqual(saved.lists[0].ids, []);
  assert.deepEqual(saved.lists[0].smart, l.lists[0].smart);
  assert.deepEqual(getIds(refreshLists(saved, {}, today), "quiet"), [
    e,
    d,
    c,
    b,
    a,
  ]);
  const stale = { lists: [{ ...next.lists[0], ids: [f] }] };
  assert.equal(retainSavedTracks(l, stale).tracks, undefined);
  assert.ok(l.tracks[f].session);
});
