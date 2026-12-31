import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import {
  snapshot,
  validate,
  materialize,
  equal,
  type Snapshot,
} from "../sync/snapshot.ts";
import { readPet, type Pet } from "../pet.ts";
import { link, type Library } from "../model.ts";

export type Backup = { library: Snapshot; pet: Pet };
export const fileLimit = 16 * 1024 * 1024;
const appId = 0x4456544e; // DVTN
const schema = [
  "CREATE TABLE tracks (id TEXT PRIMARY KEY, video_id TEXT, url TEXT, title TEXT NOT NULL, artist TEXT NOT NULL, duration_seconds INTEGER NOT NULL, play_count INTEGER NOT NULL, cover INTEGER NOT NULL, timing TEXT, renamed INTEGER NOT NULL)",
  "CREATE TABLE playlists (id TEXT PRIMARY KEY, name TEXT NOT NULL, cover INTEGER NOT NULL)",
  "CREATE TABLE playlist_tracks (playlist_id TEXT REFERENCES playlists(id), position INTEGER NOT NULL, track_id TEXT REFERENCES tracks(id), PRIMARY KEY(playlist_id, position))",
  "CREATE TABLE favorites (position INTEGER PRIMARY KEY, track_id TEXT UNIQUE REFERENCES tracks(id))",
  "CREATE TABLE settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)",
];
function insert(db: Database, table: string, values: SqlValue[][]) {
  if (!values.length) return;
  const s = db.prepare(
    "INSERT INTO " +
      table +
      " VALUES (" +
      values[0].map(() => "?").join(",") +
      ")",
  );
  try {
    for (const row of values) s.run(row);
  } finally {
    s.free();
  }
}

export function writeDatabase(
  SQL: SqlJsStatic,
  input: { library: Snapshot; pet?: Pet },
) {
  const d = validate(input.library);
  const db = new SQL.Database();
  try {
    db.run(
      "PRAGMA application_id=" +
        appId +
        "; PRAGMA user_version=1; PRAGMA foreign_keys=ON; BEGIN;",
    );
    for (const sql of schema) db.run(sql);
    insert(
      db,
      "tracks",
      d.tracks.map((t) => [
        t.id,
        t.video || null,
        t.video ? link(t.video) : null,
        t.title,
        t.author,
        t.duration,
        t.plays,
        t.cover,
        t.timing || null,
        t.custom ? 1 : 0,
      ]),
    );
    insert(
      db,
      "playlists",
      d.lists.map((l) => [l.id, l.name, l.cover]),
    );
    insert(
      db,
      "playlist_tracks",
      d.lists.flatMap((p) => p.ids.map((id, i) => [p.id, i + 1, id])),
    );
    insert(
      db,
      "favorites",
      d.likes.map((id, i) => [i + 1, id]),
    );
    insert(db, "settings", [["preferences", JSON.stringify(d.preferences)]]);
    if (d.desk) insert(db, "settings", [["desk", JSON.stringify(d.desk)]]);
    const rules = d.lists.filter((p) => p.smart).map((p) => [p.id, p.smart]);
    const labels = d.tracks
      .filter((t) => t.genre || t.mood)
      .map((t) => [t.id, { genre: t.genre, mood: t.mood }]);
    if (rules.length || labels.length)
      insert(db, "settings", [
        [
          "filters",
          JSON.stringify({
            rules: Object.fromEntries(rules),
            labels: Object.fromEntries(labels),
          }),
        ],
      ]);
    if (input.pet)
      insert(db, "settings", [["pet", JSON.stringify(readPet(input.pet))]]);
    db.run("COMMIT");
    const file = db.export();
    if (file.byteLength > fileLimit - 80)
      throw new Error("Bản sao vượt quá 16 MB.");
    return new Uint8Array(file);
  } finally {
    db.close();
  }
}

const bad = () =>
  new Error("Tệp không đúng định dạng SQLite của DevTune hoặc đã bị hỏng.");
export function readDatabase(SQL: SqlJsStatic, file: Uint8Array): Backup {
  if (
    file.length > fileLimit ||
    file.length < 100 ||
    new TextDecoder().decode(file.slice(0, 16)) !== "SQLite format 3\0"
  )
    throw bad();
  const db = new SQL.Database(new Uint8Array(file));
  try {
    db.run(
      "PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; PRAGMA hard_heap_limit=67108864;",
    );
    const read = (sql: string) => db.exec(sql)[0]?.values || [];
    if (
      read("PRAGMA application_id")[0]?.[0] !== appId ||
      read("PRAGMA user_version")[0]?.[0] !== 1
    )
      throw bad();
    // Accept only our exact tables. Never execute scripts, views or custom
    // schema supplied by the user. This runs in a time-limited Web Worker.
    const tables = read(
      "SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY rowid LIMIT 6",
    ).map((r) => r[0]);
    if (
      !equal(tables, schema) ||
      read("PRAGMA quick_check(1)")[0]?.[0] !== "ok" ||
      read("PRAGMA foreign_key_check").length
    )
      throw bad();
    const tracks = read(
      "SELECT id,video_id,url,title,artist,duration_seconds,play_count,cover,timing,renamed FROM tracks ORDER BY rowid",
    ).map(
      ([
        id,
        video,
        url,
        title,
        author,
        duration,
        plays,
        cover,
        timing,
        custom,
      ]) => {
        if (
          (custom !== 0 && custom !== 1) ||
          url !== (typeof video === "string" ? link(video) : null)
        )
          throw bad();
        return {
          id,
          video,
          title,
          author,
          duration,
          plays,
          cover,
          timing,
          custom: custom === 1,
        };
      },
    );
    const members = new Map<SqlValue, SqlValue[]>();
    for (const [list, pos, track] of read(
      "SELECT playlist_id,position,track_id FROM playlist_tracks ORDER BY playlist_id,position",
    )) {
      const ids = members.get(list) ?? [];
      if (pos !== ids.length + 1) throw bad();
      ids.push(track);
      members.set(list, ids);
    }
    const lists = read(
      "SELECT id,name,cover FROM playlists ORDER BY rowid",
    ).map(([id, name, cover]) => ({
      id,
      name,
      cover,
      ids: members.get(id) ?? [],
    }));
    const likes = read("SELECT track_id FROM favorites ORDER BY position").map(
      (r) => r[0],
    );
    const settings = new Map(
      read("SELECT name,value FROM settings LIMIT 5").map(([k, v]) => [
        k,
        String(v),
      ]),
    );
    if (
      !settings.has("preferences") ||
      [...settings.keys()].some(
        (k) =>
          k !== "preferences" && k !== "pet" && k !== "filters" && k !== "desk",
      )
    )
      throw bad();
    const desk = settings.has("desk")
      ? JSON.parse(settings.get("desk")!)
      : undefined;
    const preferences = JSON.parse(settings.get("preferences") ?? "null");
    const pet = readPet(JSON.parse(settings.get("pet") ?? "null"));
    if (settings.has("filters")) {
      const { rules, labels } = JSON.parse(settings.get("filters")!);
      if (
        !rules ||
        !labels ||
        typeof rules !== "object" ||
        typeof labels !== "object" ||
        Array.isArray(rules) ||
        Array.isArray(labels)
      )
        throw bad();
      for (const list of lists) {
        if (typeof list.id === "string" && Object.hasOwn(rules, list.id))
          Object.assign(list, { smart: rules[list.id] });
      }
      for (const track of tracks) {
        if (typeof track.id === "string" && Object.hasOwn(labels, track.id)) {
          const { genre, mood } = labels[track.id];
          Object.assign(track, { genre, mood });
        }
      }
    }
    return {
      library: validate({ v: 1, tracks, lists, likes, preferences, desk }),
      pet,
    };
  } catch {
    throw bad();
  } finally {
    db.close();
  }
}

// Always retain local-only audio. If the same playlist has changed, keep
// both versions. Re-importing exactly the same file is idempotent.
export function restoredLibrary(
  l: Library,
  other: Snapshot,
  appearance: boolean,
): Library {
  const ours = snapshot(l),
    incoming = validate(other);
  const tracks = new Map(ours.tracks.map((t) => [t.id, t]));
  for (const track of incoming.tracks) {
    const current = tracks.get(track.id);
    if (!current) tracks.set(track.id, track);
    else if (track.mood || track.genre)
      tracks.set(track.id, {
        ...current,
        mood: current.mood || track.mood,
        genre: current.genre || track.genre,
      });
  }
  const lists = ours.lists.slice();
  for (const list of incoming.lists) {
    if (
      lists.some(
        (x) =>
          x.name === list.name &&
          x.cover === list.cover &&
          equal(x.smart, list.smart) &&
          equal(x.ids, list.ids),
      )
    )
      continue;
    const collision =
      lists.some((x) => x.id === list.id) ||
      l.lists.some((x) => x.id === list.id);
    lists.push(collision ? { ...list, id: crypto.randomUUID() } : list);
  }
  const next = validate({
    v: 1,
    tracks: [...tracks.values()],
    lists,
    likes: [...new Set([...ours.likes, ...incoming.likes])],
    preferences: appearance ? incoming.preferences : ours.preferences,
  });
  return materialize(l, next);
}
