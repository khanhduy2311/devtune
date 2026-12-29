import assert from "node:assert/strict";
import test from "node:test";
import {
  youtubeData,
  playlistId,
  secondsOf,
} from "../src/account/youtubeData.ts";
import { csvTracks, placeholders } from "../src/account/takeout.ts";
import {
  importPlaylist,
  openOnline,
  persistentLibrary,
  retainSavedTracks,
} from "../src/account/library.ts";
import { readPet, listened, milestone, petTime } from "../src/pet.ts";
import { palettes, themeStyle, rawAccent, isHex } from "../src/theme.ts";
import { getIds } from "../src/model.ts";

const left = "0123456789x",
  right = "abcdefghijk",
  album = "PL_demos_1234";
const entry = (id, enabled = true) => ({
  id,
  snippet: { title: "Bài mẫu " + id, channelTitle: "Kênh thử" },
  status: { embeddable: enabled, privacyStatus: "public" },
  contentDetails: { duration: "PT1H1M07S" },
});
const ok = (items, nextPageToken) => Response.json({ items, nextPageToken });
const client = (call) => youtubeData(call, new AbortController().signal);

test("YouTube paginates the channel, fetches durations in batches and keeps source order", async () => {
  const seen = [];
  const api = client(async (resource, q) => {
    seen.push([resource, q]);
    if (resource === "channels")
      return ok([
        {
          snippet: {
            title: "Kênh",
            thumbnails: { medium: { url: "https://unknown.example/fake.png" } },
          },
        },
      ]);
    if (resource === "playlists")
      return q.pageToken
        ? ok([{ id: "PL_demos_5678", snippet: { title: "Sau" } }])
        : ok([{ id: album, snippet: { title: "Đầu" } }], "page2");
    if (resource === "playlistItems")
      return q.pageToken
        ? ok([{ contentDetails: { videoId: left } }, {}])
        : ok(
            [left, right, "x1234567890", "not-found-1"].map((videoId) => ({
              contentDetails: { videoId },
            })),
            "page2",
          );
    if (resource === "videos")
      return ok([entry(right), entry("x1234567890", false), entry(left)]);
  });
  const data = await api.catalog();
  assert.equal(data.channel, "Kênh");
  assert.equal(data.picture, undefined);
  assert.deepEqual(
    data.albums.map((p) => p.title),
    ["Video đã thích", "Đầu", "Sau"],
  );
  const progress = [];
  const { tracks, skipped } = await api.contents(album, (n) =>
    progress.push(n),
  );
  assert.deepEqual(progress, [4, 6]);
  assert.equal(skipped, 4);
  assert.deepEqual(
    tracks.map((t) => t.video),
    [left, right],
  );
  assert.equal(tracks[0].duration, 3667);
  assert.equal(seen.filter((s) => s[0] === "videos").length, 1);
  assert.equal(seen.find((s) => s[0] === "playlists")[1].mine, "true");
  assert.equal(secondsOf("P1DT1.5S"), 86402);
  assert.equal(secondsOf("not-a-time"), 0);
});
test("Liked videos can use the rated feed, while unavailable lists and auth errors are explicit", async () => {
  const api = client(async (resource, q) => {
    if (resource === "videos") {
      assert.equal(q.myRating, "like");
      return ok([entry(left)]);
    }
    return Response.json({}, { status: 403 });
  });
  assert.equal((await api.contents("LL")).tracks[0].video, left);
  await assert.rejects(api.contents("WL"), /Xem sau/);
  await assert.rejects(
    client(async () => Response.json({}, { status: 401 })).contents("LL"),
    /hết hạn/,
  );
  await assert.rejects(
    client(async () => ok([], "same")).catalog(),
    /trùng lặp/,
  );
});
test("link and Takeout import reject unrelated hosts and deduplicate video IDs", () => {
  assert.equal(
    playlistId("https://music.youtube.com/playlist?list=" + album),
    album,
  );
  assert.equal(
    playlistId("https://youtube.com.fake.test/playlist?list=" + album),
    undefined,
  );
  assert.equal(
    playlistId("https://bad@www.youtube.com/playlist?list=" + album),
    undefined,
  );
  assert.deepEqual(
    csvTracks(
      "\uFEFFThứ tự,ID video\r\n1," +
        left +
        "\r\n2,https://youtu.be/" +
        right +
        "\r\n3," +
        left,
    ),
    [left, right],
  );
});
test("opening YouTube is ephemeral until a favorite or a copy is saved", () => {
  const empty = {
    tracks: {},
    lists: [],
    likes: [],
    history: [],
    view: "library",
  };
  const tracks = placeholders([left, right]);
  const opened = {
    ...empty,
    ...openOnline(empty, album, "Thử nghiệm", tracks),
  };
  assert.deepEqual(getIds(opened, "library"), []);
  assert.deepEqual(
    getIds(opened, opened.view),
    tracks.map((t) => t.id),
  );
  assert.deepEqual(persistentLibrary(opened), empty);
  const liked = {
    ...opened,
    ...retainSavedTracks(opened, { likes: [tracks[0].id] }),
  };
  assert.deepEqual(Object.keys(persistentLibrary(liked).tracks), [
    tracks[0].id,
  ]);
  const copied = persistentLibrary({
    ...opened,
    ...importPlaylist(opened, "Bản riêng", tracks, "copy", true),
  });
  assert.deepEqual(
    copied.likes,
    tracks.map((t) => t.id),
  );
  assert.equal(copied.lists.length, 1);
  assert.deepEqual(copied.lists[0].ids, copied.likes);
  assert.deepEqual(getIds(copied, "library"), copied.likes);
});
test("Pixel Pet progresses with actual audio, ignoring seeks, stalls and invalid settings", () => {
  const start = { position: 10, now: 5000 };
  assert.equal(listened(start, { position: 12, now: 7000 }), 2);
  assert.equal(listened(start, { position: 28, now: 5500 }), 0);
  assert.equal(listened(start, { position: 10, now: 6500 }), 0);
  assert.equal(listened(undefined, start), 0);
  assert.equal(milestone(899).next.id, "leaf");
  assert.equal(milestone(900).next.id, "shades");
  assert.equal(milestone(28800).progress, 1);
  assert.equal(readPet({ seconds: 900, item: "crown" }).item, "phones");
  assert.equal(readPet({ seconds: 900, item: "leaf" }).item, "leaf");
  assert.equal(petTime(3660), "1 giờ 1 phút");
});
test("Theme Studio preserves the chosen fill, improves dark text and clamps opacity", () => {
  assert.equal(palettes.length, 12);
  assert.equal(isHex("url(fake)"), false);
  assert.equal(rawAccent({ theme: -1, accent: "bad" }), palettes[0].accent);
  for (const theme of palettes.keys()) {
    const result = themeStyle({ theme, accent: "#000000", glass: 90 });
    assert.equal(result["--paint"], "#000000");
    assert.notEqual(result["--accent"], "#000000");
    assert.equal(result["--on-paint"], "#ffffff");
    assert.equal(result["--glass"], "70%");
  }
});
