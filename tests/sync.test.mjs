import test from "node:test";
import assert from "node:assert/strict";
import demo from "../src/demo.json" with { type: "json" };
import album from "../src/test-playlist.json" with { type: "json" };
import {
  snapshot,
  materialize,
  mergeBook,
  merge,
  validate,
} from "../src/sync/snapshot.ts";
import { newCode, unlock, pairingCode } from "../src/sync/crypto.ts";
import api from "../api/sync.js";

function device() {
  const [a, b, c] = album.tracks;
  const file = {
    id: "file-7",
    localFile: true,
    title: "Private file.wav",
    duration: 42,
    author: "Just me",
    plays: 1,
    cover: 2,
  };
  const tracks = Object.fromEntries(
    [demo[0], a, file, b, c].map((t) => [t.id, { ...t }]),
  );
  return {
    tracks,
    installedPlaylists: { test: "old-123" },
    likes: [file.id, b.id],
    lists: [
      {
        id: "old-123",
        name: "test",
        ids: [a.id, file.id, b.id, c.id],
        cover: 5,
      },
    ],
    theme: 0,
    wallpaper: "neon",
    animated: true,
    mono: true,
    waveStyle: "ribbon",
    username: "Dev",
    avatar: 3,
    volume: 18,
    loopPlaylist: true,
    view: "old-123",
    history: [a.id, file.id],
  };
}
test("only share whitelisted metadata, and restore trusted demo files", () => {
  const d = device(),
    s = snapshot(d);
  assert.doesNotMatch(
    JSON.stringify(s),
    /Private file|file-7|Just me|localFile|peaks|filename|loopPlaylist|history|volume|installedPlaylists|old-123/,
  );
  assert.equal(s.lists[0].id, "test");
  const copy = structuredClone(s);
  copy.tracks[1].filename = "outside.mp3";
  copy.tracks[0].peaks = [99];
  copy.tracks[1].localFile = true;
  const next = materialize(d, validate(copy));
  assert.deepEqual(next, d);
  assert.deepEqual(snapshot(next), s);
});
test("incoming reorders preserve local-only tracks, likes, view and volume", () => {
  const d = device(),
    s = snapshot(d);
  s.lists[0].ids.reverse();
  s.preferences.theme = 4;
  const next = materialize(d, s);
  assert.equal(next.lists[0].ids.at(-1), "file-7");
  assert.equal(next.view, "old-123");
  assert.equal(next.theme, 4);
  assert.equal(next.volume, 18);
  assert.deepEqual(next.likes, d.likes);
  assert.deepEqual(snapshot(next), s);
  s.lists = [];
  const after = materialize(next, s);
  assert.equal(after.view, "library");
  assert.ok(after.tracks["file-7"]);
});
test("reject invalid fields, duplicate IDs, dangling references and unknown schema", () => {
  for (const change of [
    (s) => s.v++,
    (s) => s.tracks.push(s.tracks[0]),
    (s) => (s.lists[0].id = "constructor"),
    (s) => (s.lists[0].id = "history"),
    (s) => (s.tracks[1].video = "no"),
    (s) => (s.tracks[1].duration = Infinity),
    (s) => s.lists[0].ids.push("file-7"),
    (s) => (s.tracks[1].plays = 100),
    (s) => s.likes.push(s.likes[0]),
    (s) => (s.preferences.theme = 12),
    (s) => (s.preferences.glass = 71),
    (s) => (s.preferences.accent = "url(bad)"),
    (s) => (s.preferences.waveStyle = "unknown"),
  ]) {
    const doc = snapshot(device());
    change(doc);
    assert.throws(() => validate(doc), /không hợp lệ/);
  }
});
test("reconcile ordering, likes, and field edits made independently", () => {
  const base = snapshot(device()),
    a = structuredClone(base),
    b = structuredClone(base);
  a.tracks[1].plays = 5;
  a.preferences.theme = 4;
  a.lists[0].name = "Work";
  a.likes = [];
  b.tracks[1].title = "New name";
  b.tracks[1].custom = true;
  b.preferences.mono = false;
  b.lists[0].ids.reverse();
  b.likes.unshift("demo-0");
  const result = merge(base, a, b);
  assert.equal(result.tracks[1].plays, 5);
  assert.equal(result.tracks[1].title, "New name");
  assert.equal(result.tracks[1].custom, true);
  assert.equal(result.preferences.theme, 4);
  assert.equal(result.preferences.mono, false);
  assert.equal(result.lists[0].name, "Work");
  assert.deepEqual(result.lists[0].ids, b.lists[0].ids);
  assert.deepEqual(result.likes, ["demo-0"]);
  assert.deepEqual(merge(base, b, a), result);
});
test("independent additions survive removal of an unrelated song", () => {
  const base = snapshot(device()),
    a = structuredClone(base),
    b = structuredClone(base);
  a.tracks.splice(1, 1);
  a.lists[0].ids.shift();
  a.tracks.push(album.tracks[3]);
  a.lists[0].ids.push(album.tracks[3].id);
  b.tracks.unshift(album.tracks[4]);
  b.lists[0].ids.unshift(album.tracks[4].id);
  const result = merge(base, validate(a), validate(b));
  assert.deepEqual(
    result.lists[0].ids,
    [4, 1, 2, 3].map((i) => album.tracks[i].id),
  );
  assert.equal(result.tracks.length, 5);
});
test("first pairing respects server deletions and never erases the existing library", () => {
  const base = snapshot(device()),
    a = structuredClone(base),
    b = structuredClone(base);
  a.preferences.wallpaper = "auto";
  a.likes = [];
  b.lists = [];
  b.preferences.wallpaper = "rain";
  assert.deepEqual(merge(base, a, b, true), b);
  a.lists.push({ id: "new", name: "New", ids: ["demo-0"], cover: 2 });
  const pair = merge(base, a, b, true);
  assert.equal(pair.lists.length, 1);
  assert.equal(pair.lists[0].id, "new");
});
test("pairing invitations, separate access proof, and encrypted round-trip", async () => {
  const data = snapshot(device()),
    code = newCode();
  assert.equal(pairingCode("  " + code + " "), code);
  assert.equal(pairingCode("https://example.test/#pair=" + code), code);
  assert.equal(pairingCode(code + "-"), "");
  assert.equal(pairingCode("bad"), "");
  const sender = await unlock(code),
    receiver = await unlock(code);
  assert.equal(sender.proof, receiver.proof);
  assert.equal(sender.proof.length, 43);
  assert.ok(!code.includes(sender.proof));
  const box = await sender.seal(data);
  assert.notEqual(box, await sender.seal(data));
  assert.doesNotMatch(box, /demo-0|preferences|dt1\./);
  assert.deepEqual(await receiver.open(box), data);
  await assert.rejects((await unlock(newCode())).open(box), /xác minh/);
  await assert.rejects(receiver.open(box.slice(1)), /xác minh/);
  await assert.rejects(sender.seal("A".repeat(400000)), /quá lớn/);
});
test("API rejects missing authorization, cross-site requests and unsafe mutations before storage", async () => {
  const url = "https://example.test/api/sync",
    proof = (await unlock(newCode())).proof;
  async function call(data, extra = {}, method = "POST") {
    const headers = {
      origin: "https://example.test",
      authorization: "Bearer " + proof,
      "content-type": "application/json",
      "x-devtune": "sync-v1",
      ...extra,
    };
    const reply = await api.fetch(
      new Request(url, {
        method,
        headers,
        body: method === "POST" ? JSON.stringify(data) : undefined,
      }),
    );
    assert.match(reply.headers.get("cache-control"), /no-store/);
    return reply.status;
  }
  assert.equal(await call({}, {}, "GET"), 405);
  assert.equal(
    await call({ action: "read" }, { origin: "https://another.test" }),
    403,
  );
  assert.equal(await call({ action: "read" }, { authorization: "" }), 401);
  assert.equal(await call({ action: "update", box: "A".repeat(100) }), 400);
  assert.equal(await call({ action: "delete", version: "*" }), 400);
  assert.equal(await call({ action: "create", box: "a".repeat(395000) }), 413);
  assert.equal(await call({ action: "create", box: "{}" }), 400);
});

const task = (id, text = id, done = false) => ({ id, text, done });
const book = (note, tasks = [], selected = "") => ({
  board: { tasks, selected },
  note,
});
test("a device without desk sharing can update likes without erasing a shared book", () => {
  const bare = snapshot(device());
  const cloud = { ...bare, desk: book("ghi chú", [task("t")]) };
  const ours = { ...bare, likes: [] };
  const merged = merge(cloud, ours, cloud);
  assert.equal(merged.desk.note, "ghi chú");
  assert.deepEqual(merged.likes, []);
  assert.deepEqual(merge(cloud, cloud, bare), cloud);
  assert.deepEqual(merge(bare, bare, cloud, true), cloud);
});
test("book uses field-level merges, keeps an edit over a deletion and follows pin changes", () => {
  const old = book("Notes", [task("a"), task("b"), task("c")], "a");
  const first = book(
    "Notes",
    [task("a", "today"), task("b", "fix"), task("d")],
    "d",
  );
  const second = book("New", [task("a", "a", true), task("c"), task("e")]);
  const result = mergeBook(old, first, second);
  assert.deepEqual(result.board.tasks.map((t) => t.id).sort(), [
    "a",
    "b",
    "d",
    "e",
  ]);
  assert.deepEqual(
    result.board.tasks.find((t) => t.id === "a"),
    task("a", "today", true),
  );
  assert.equal(result.note, "New");
  assert.equal(result.board.selected, "d");
  assert.equal(mergeBook(old, book(""), old).note, "");
});
test("initial opt-in and simultaneous note edits keep both texts without accumulating copies", () => {
  const a = book("Ý tưởng X", [task("x")]),
    b = book("Ý tưởng Y", [task("y")]);
  const merged = mergeBook(undefined, a, b, true);
  assert.equal(merged.board.tasks.length, 2);
  assert.ok(merged.note.includes(a.note) && merged.note.includes(b.note));
  assert.equal(mergeBook(book("A"), b, a).note, merged.note);
  assert.equal(mergeBook(undefined, merged, b).note, merged.note);
  assert.deepEqual(mergeBook(undefined, book(""), b, true), b);
  assert.deepEqual(mergeBook(undefined, undefined, b), b);
});
test("invalid or oversized books never silently truncate data", () => {
  const wrap = (desk) => validate({ ...snapshot(device()), desk });
  assert.throws(() => wrap(book("n", [task("a"), task("a")])));
  assert.throws(() => wrap(book("n", [task("a", "x".repeat(221))])));
  assert.throws(() => wrap(book("n", [task("a")], "lost")));
  assert.throws(() => wrap(book("x".repeat(60001))));
  assert.throws(() =>
    mergeBook(undefined, book("n".repeat(34000)), book("m".repeat(28000))),
  );
  assert.throws(() =>
    mergeBook(
      undefined,
      book(
        "",
        Array.from({ length: 300 }, (_, i) => task(String(i))),
      ),
      book("", [task("x")]),
    ),
  );
  const clean = wrap({ ...book("hi"), journal: "private", progress: 123 });
  assert.deepEqual(clean.desk, book("hi"));
});
