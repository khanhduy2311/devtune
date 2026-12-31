import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { snapshot } from "../src/sync/snapshot.ts";
import { readPet, lookOf, changeLook } from "../src/pet.ts";
import { lead, guest, furnish } from "../src/universe.ts";
import { defaultRule, refreshLists } from "../src/smart.ts";
import { newCode, unlock } from "../src/sync/crypto.ts";
import {
  readDatabase,
  writeDatabase,
  restoredLibrary,
} from "../src/backup/sqlite.ts";
import { isLocked, lock, unlockFile } from "../src/backup/lock.ts";

const SQL = await initSqlJs();
const pet = readPet({ seconds: 1200, item: "leaf", name: "Đốm", coat: 2 });
const video = (v = "0123456789a") => ({
  id: "yt-" + v,
  video: v,
  title: "Đổi tên ' ; DROP TABLE tracks; --",
  author: "Chill",
  cover: 2,
  plays: 4,
  duration: 78,
  custom: true,
});
function library() {
  const a = video(),
    b = video("s1234567890");
  const local = {
    id: "file-1",
    localFile: true,
    title: "private.wav",
    duration: 5,
  };
  const transient = { ...video("online-1234"), session: true };
  const tracks = Object.fromEntries(
    [a, local, b, transient].map((t) => [t.id, t]),
  );
  return {
    tracks,
    view: "work",
    likes: [local.id, b.id, a.id],
    lists: [
      { id: "work", name: "Tập trung", cover: 0, ids: [b.id, local.id, a.id] },
      {
        id: "stream",
        name: "Watch only",
        youtube: "PL123456789",
        cover: 2,
        ids: [transient.id],
      },
    ],
    history: [local.id],
    username: "Châu",
    theme: 1,
    accent: "#22eecc",
    glass: 10,
    wallpaper: "rain",
    waveStyle: "ribbon",
    mono: true,
    animated: false,
    volume: 75,
    loopPlaylist: true,
    avatar: 0,
  };
}
test("portable SQLite stores only saved metadata, preserves order and exports no credentials or files", () => {
  const doc = { library: snapshot(library()), pet };
  const unsafe = structuredClone(doc);
  unsafe.library.tracks[0].peaks = [1, 2];
  unsafe.library.preferences.secret = "private-token";
  unsafe.pet.access = "cookie-value";
  const bytes = writeDatabase(SQL, unsafe);
  assert.equal(
    new TextDecoder().decode(bytes.slice(0, 16)),
    "SQLite format 3\0",
  );
  assert.doesNotMatch(
    new TextDecoder().decode(bytes),
    /cookie-value|private-token|Watch only|peaks|file-1|private.wav|online-1234/,
  );
  const db = new SQL.Database(bytes);
  try {
    assert.deepEqual(
      db.exec(
        "SELECT url,duration_seconds,play_count FROM tracks JOIN playlist_tracks ON track_id=tracks.id ORDER BY position",
      )[0].values,
      [
        ["https://www.youtube.com/watch?v=s1234567890", 78, 4],
        ["https://www.youtube.com/watch?v=0123456789a", 78, 4],
      ],
    );
    assert.deepEqual(
      db
        .exec("SELECT track_id FROM favorites ORDER BY position")[0]
        .values.flat(),
      doc.library.likes,
    );
  } finally {
    db.close();
  }
  assert.deepEqual(readDatabase(SQL, bytes), doc);
});
test("SQLite round trips multiple pet outfits and imports the original cat format", () => {
  const collection = changeLook(
    {
      ...furnish(guest(lead(pet, "shiba"), "penguin"), 2, "lava"),
      motion: "gentle",
      rooftop: false,
      show: true,
    },
    { name: "Su", head: "mage", eyes: "stars", neck: "tie", color: "#af8edc" },
  );
  const file = writeDatabase(SQL, {
    library: snapshot(library()),
    pet: collection,
  });
  assert.deepEqual(readDatabase(SQL, file).pet, collection);
  const db = new SQL.Database(file);
  try {
    db.run("UPDATE settings SET value=? WHERE name='pet'", [
      JSON.stringify({
        coat: 1,
        name: "Kem",
        seconds: 0,
        item: "crown",
        show: false,
      }),
    ]);
    const restored = readDatabase(SQL, db.export()).pet;
    assert.deepEqual(lookOf(restored), {
      name: "Kem",
      color: "#eff1ff",
      head: "crown",
      eyes: "none",
      neck: "none",
    });
    assert.equal(restored.show, false);
  } finally {
    db.close();
  }
});
test("SQLite and sync preserve rules and authored labels, without exposing listening history or computed results", () => {
  const l = library();
  const { id } = video();
  const rule = {
    ...defaultRule,
    genre: "Indie",
    mood: "Vui vẻ",
    sort: "most",
    history: "week",
    limit: 10,
  };
  Object.assign(l.tracks[id], { genre: "Indie", mood: "Vui vẻ" });
  l.lists.push({
    id: "week",
    name: "Gần đây",
    cover: 1,
    smart: rule,
    ids: [id, "file-1"],
  });
  const doc = snapshot(l);
  assert.deepEqual(doc.lists.at(-1).ids, []);
  assert.deepEqual(doc.lists.at(-1).smart, rule);
  const bytes = writeDatabase(SQL, { library: doc, pet });
  const restored = readDatabase(SQL, bytes);
  assert.deepEqual(restored.library, doc);
  const db = new SQL.Database(bytes);
  try {
    assert.equal(
      db.exec("SELECT * FROM playlist_tracks WHERE playlist_id='week'").length,
      0,
    );
    db.run("UPDATE settings SET value=? WHERE name='filters'", [
      JSON.stringify({ rules: { week: { ...rule, limit: -30 } }, labels: {} }),
    ]);
    assert.throws(() => readDatabase(SQL, db.export()));
    db.run("UPDATE settings SET value=? WHERE name='filters'", [
      JSON.stringify({
        rules: { week: rule },
        labels: { [id]: { mood: "Unknown" } },
      }),
    ]);
    assert.throws(() => readDatabase(SQL, db.export()));
  } finally {
    db.close();
  }
  const imported = restoredLibrary(library(), restored.library, false);
  const next = restoredLibrary(imported, restored.library, false);
  assert.equal(next.lists.filter((list) => list.smart).length, 1);
  assert.equal(next.tracks[id].mood, "Vui vẻ");
  const day = "2026-04-03";
  const populated = refreshLists(next, { [day]: { [id]: [30000, 1] } }, day);
  assert.deepEqual(populated.lists.find((p) => p.smart).ids, [id]);
  assert.deepEqual(snapshot(populated).lists.find((p) => p.smart).ids, []);
  assert.deepEqual(
    refreshLists(populated, {}, day).lists.find((p) => p.smart).ids,
    [],
  );
});
test("SQLite restore rejects foreign files, unexpected tables and invalid contents", () => {
  assert.throws(() => readDatabase(SQL, new Uint8Array(120)), /SQLite/);
  const file = writeDatabase(SQL, { library: snapshot(library()), pet });
  for (const edit of [
    "PRAGMA application_id=5",
    "PRAGMA user_version=3",
    "CREATE VIEW extra AS SELECT * FROM tracks",
    "DELETE FROM tracks",
    "UPDATE tracks SET url='https://example.org/elsewhere'",
    "UPDATE tracks SET play_count=-1",
    "UPDATE tracks SET duration_seconds=99999999999",
    "UPDATE playlist_tracks SET position=8 WHERE position=1",
    "UPDATE settings SET value='bad' WHERE name='preferences'",
  ]) {
    const db = new SQL.Database(file);
    try {
      db.run(edit);
      assert.throws(() => readDatabase(SQL, db.export()), /SQLite/, edit);
    } finally {
      db.close();
    }
  }
});
test("restoring a changed playlist keeps both versions, existing media, and user choices", () => {
  const local = library(),
    incoming = snapshot(local);
  incoming.lists[0].ids.reverse();
  incoming.tracks[0].title = "Đổi tên trong bản sao";
  incoming.preferences.theme = 4;
  incoming.tracks.push(video("new-abc-123"));
  incoming.likes.unshift("yt-new-abc-123");
  const first = restoredLibrary(local, incoming, false);
  assert.equal(first.lists.length, 3);
  assert.equal(first.lists[0].ids[1], "file-1");
  assert.deepEqual(first.lists[1].ids, incoming.lists[0].ids);
  assert.equal(first.lists[2].youtube, "PL123456789");
  assert.equal(first.theme, 1);
  assert.equal(
    first.tracks["yt-0123456789a"].title,
    local.tracks["yt-0123456789a"].title,
  );
  assert.ok(first.tracks["file-1"].localFile);
  assert.ok(first.likes.includes("yt-new-abc-123"));
  const again = restoredLibrary(first, incoming, true);
  assert.deepEqual(again.lists, first.lists);
  assert.equal(again.theme, 4);
  assert.deepEqual(again.likes, first.likes);
});
test("encrypted file requires the password, a fresh salt and an intact payload", async () => {
  const source = writeDatabase(SQL, { library: snapshot(library()), pet });
  const pw = "correct horse 🌙";
  const file = await lock(source, pw);
  assert.ok(isLocked(file));
  assert.ok(!isLocked(source));
  assert.notDeepEqual(file, await lock(source, pw));
  assert.ok(!new TextDecoder().decode(file).includes("SQLite format 3"));
  assert.deepEqual(await unlockFile(file, pw), source);
  await assert.rejects(unlockFile(file, "wrong"), /Sai mật khẩu/);
  file[file.length - 1] ^= 1;
  await assert.rejects(unlockFile(file, pw), /Sai mật khẩu/);
});
test("account cloud snapshots are compressed, encrypted SQLite, and v1 JSON remains readable", async () => {
  const source = snapshot(library());
  const file = writeDatabase(SQL, { library: source });
  const code = newCode();
  const vault = await unlock(code);
  const box = await vault.seal(file);
  assert.ok(box.length < file.length);
  const bytes = await (await unlock(code)).open(box);
  assert.ok(bytes instanceof Uint8Array);
  assert.deepEqual(readDatabase(SQL, bytes).library, source);
  assert.deepEqual(await vault.open(await vault.seal(source)), source);
  await assert.rejects((await unlock(newCode())).open(box), /xác minh/);
});

test("cloud SQLite round-trips the optional book but ordinary music backups exclude it", () => {
  const desk = {
    board: {
      tasks: [{ id: "dev1", text: "Fix tối nay", done: false }],
      selected: "dev1",
    },
    note: "Viết #1\n✓ ✨",
  };
  const user = { ...library(), desk };
  const normal = snapshot(user);
  assert.equal(normal.desk, undefined);
  const cloud = { ...normal, desk };
  const restored = readDatabase(SQL, writeDatabase(SQL, { library: cloud }));
  assert.deepEqual(restored.library, cloud);
  const local = readDatabase(SQL, writeDatabase(SQL, { library: normal }));
  assert.equal(local.library.desk, undefined);
});
