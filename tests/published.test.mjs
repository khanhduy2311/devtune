import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installAlbum, linkedPlaylist } from "../src/published.ts";
import { playlistTime, clock, link, readVideos } from "../src/model.ts";

const album = JSON.parse(
  readFileSync(new URL("../src/test-playlist.json", import.meta.url)),
);
const ids = album.tracks.map((t) => t.id);
const jump = new URL("https://devtune-six.vercel.app/?playlist=test");
const before = {
  tracks: { demo: { id: "demo", title: "Existing" } },
  lists: [{ id: "old", name: "Existing", ids: ["demo"], cover: 4 }],
  likes: ["demo"],
  history: ["demo"],
  view: "old",
  theme: 1,
};
test("The published test playlist contains nine ordered video links and 40:09 of music", () => {
  assert.equal(ids.length, 9);
  assert.equal(new Set(ids).size, 9);
  assert.deepEqual(
    readVideos(album.tracks.map((t) => link(t.video)).join(" ")).ids.map(
      (v) => "yt-" + v,
    ),
    ids,
  );
  assert.deepEqual(
    album.tracks.map((t) => clock(t.duration)),
    ["2:54", "3:39", "3:35", "6:56", "5:03", "5:53", "3:14", "4:43", "4:12"],
  );
  for (const t of album.tracks) {
    assert.equal(t.plays, 1);
    assert(t.author && t.title);
    assert.deepEqual(Object.keys(t).sort(), [
      "author",
      "cover",
      "duration",
      "id",
      "plays",
      "title",
      "video",
    ]);
  }
  const timing = playlistTime(album.tracks);
  assert.equal(clock(timing.total), "40:09");
  assert.equal(timing.withRepeats, timing.total);
});
test("An existing browser receives the album without losing settings, favorites or history", () => {
  const fresh = installAlbum(before, album);
  assert.deepEqual(fresh.lists[1].ids, ids);
  assert.equal(linkedPlaylist(fresh, jump), "test");
  assert.equal(
    linkedPlaylist(fresh, new URL("https://example.org/?playlist=unknown")),
    undefined,
  );
  assert.equal(fresh.lists[0], before.lists[0]);
  for (const k of ["history", "likes", "theme", "view"])
    assert.equal(fresh[k], before[k]);
  assert.equal(installAlbum(fresh, album), fresh);
  assert.equal(before.lists.length, 1);
  assert.deepEqual(Object.keys(before.tracks), ["demo"]);
});
test("A local copy keeps its ID, cover, custom names, plays and ordering while missing durations are filled", () => {
  const saved = {
    ...album.tracks[1],
    title: "My version",
    custom: true,
    plays: 4,
    timing: "unavailable",
    duration: 0,
  };
  const existing = {
    id: "my-id",
    name: " TEST ",
    cover: 2,
    ids: [ids[1], "demo"],
  };
  const result = installAlbum(
    {
      ...before,
      tracks: { ...before.tracks, [saved.id]: saved },
      lists: [existing],
    },
    album,
  );
  assert.equal(result.lists.length, 1);
  assert.equal(result.lists[0].cover, 2);
  assert.equal(linkedPlaylist(result, jump), existing.id);
  assert.deepEqual(result.lists[0].ids, [
    ...existing.ids,
    ids[0],
    ...ids.slice(2),
  ]);
  assert.equal(result.tracks[saved.id].title, saved.title);
  assert.equal(result.tracks[saved.id].plays, 4);
  assert.equal(result.tracks[saved.id].duration, 219);
  assert.equal(result.tracks[saved.id].timing, undefined);
});
test("Reloads respect local edits and do not resurrect deleted items", () => {
  const data = JSON.parse(JSON.stringify(installAlbum(before, album)));
  data.lists[1].name = "Renamed";
  data.lists[1].ids.pop();
  delete data.tracks[ids.at(-1)];
  const result = installAlbum(data, album);
  assert.equal(result.lists[1].name, "Renamed");
  assert.deepEqual(result.lists[1].ids, ids.slice(0, -1));
  assert.equal(result.tracks[ids.at(-1)], undefined);
  const deleted = { ...result, lists: result.lists.slice(0, 1) };
  assert.equal(installAlbum(deleted, album).lists.length, 1);
  assert.equal(linkedPlaylist(deleted, jump), undefined);
});
