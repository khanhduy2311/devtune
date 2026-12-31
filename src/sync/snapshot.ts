import { maxTasks, maxNote, readBoard, type Board } from "../desk/board.ts";
import demo from "../demo.json" with { type: "json" };
import { maxGlass, isHex, palettes } from "../theme.ts";
import { restoreBrowsing } from "../account/library.ts";
import { genres, moods, readRule } from "../smart.ts";
import {
  waveStyles,
  wallpapers,
  type Library,
  type List,
  type Track,
} from "../model.ts";

// Only these fields can cross devices. Demo audio paths and peaks are always
// taken from this build. Files imported by the listener never leave the device.
type SharedTrack = Omit<Track, "filename" | "localFile" | "peaks">;
type Preferences = Pick<
  Library,
  | "username"
  | "avatar"
  | "theme"
  | "accent"
  | "glass"
  | "waveStyle"
  | "wallpaper"
  | "mono"
  | "animated"
>;
export type Book = { board: Board; note: string };
export type Snapshot = {
  v: 1;
  tracks: SharedTrack[];
  lists: List[];
  likes: string[];
  preferences: Preferences;
  desk?: Book;
};
const bundled = new Map(demo.map((item) => [item.id, item]));
const builtIns = ["library", "history", "likes"];
const invalid = (): never => {
  throw new Error("Dữ liệu đồng bộ không hợp lệ hoặc thuộc phiên bản khác.");
};
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return invalid();
  return v as Record<string, unknown>;
}
function str(value: unknown, limit = 512) {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= limit
    ? value
    : invalid();
}
function integer(n: unknown, max: number, min = 0) {
  return typeof n === "number" &&
    Number.isSafeInteger(n) &&
    n >= min &&
    n <= max
    ? n
    : invalid();
}
function option<T>(v: unknown, options: readonly T[]): T {
  return options.includes(v as T) ? (v as T) : invalid();
}
function readTrack(value: unknown): SharedTrack {
  const t = object(value);
  const id = str(t.id, 32);
  const entry = bundled.get(id);
  if (!entry && (!/^yt-[\w-]{11}$/.test(id) || id.slice(3) !== t.video))
    return invalid();
  return {
    id,
    title: str(t.title),
    author: str(t.author),
    cover: integer(t.cover, 8),
    plays: integer(t.plays, 99, 1),
    duration: entry?.duration ?? integer(t.duration, 31536000),
    ...(!entry ? { video: id.slice(3) } : {}),
    ...(t.custom === true ? { custom: true } : {}),
    ...(t.genre ? { genre: option(t.genre, genres) } : {}),
    ...(t.mood ? { mood: option(t.mood, moods) } : {}),
    ...(!entry && t.timing != null
      ? { timing: option(t.timing, ["unavailable", "live"] as const) }
      : {}),
  };
}
function distinct<T extends { id: string }>(
  items: unknown,
  read: (item: unknown) => T,
) {
  if (!Array.isArray(items)) return invalid();
  const result = items.map(read);
  if (new Set(result.map((item) => item.id)).size !== result.length)
    return invalid();
  return result;
}
function validateBook(value: unknown): Book {
  const raw = object(value),
    data = object(raw.board);
  if (
    typeof raw.note !== "string" ||
    raw.note.length > maxNote ||
    !Array.isArray(data.tasks) ||
    data.tasks.length > maxTasks
  )
    return invalid();
  const board = readBoard(data);
  if (
    board.tasks.length !== data.tasks.length ||
    board.selected !== data.selected
  )
    return invalid();
  for (const [i, item] of data.tasks.entries()) {
    const clean = board.tasks[i];
    if (item.text !== clean.text || item.done !== clean.done) return invalid();
  }
  return { board, note: raw.note };
}
export function validate(value: unknown): Snapshot {
  const data = object(value);
  if (data.v !== 1) return invalid();
  const tracks = distinct(data.tracks, readTrack);
  const valid = new Set(tracks.map((t) => t.id));
  function ids(v: unknown): string[] {
    if (
      !Array.isArray(v) ||
      v.length !== new Set(v).size ||
      !v.every((id) => valid.has(id))
    )
      return invalid();
    return v;
  }
  const lists = distinct(data.lists, (item) => {
    const list = object(item);
    const id = str(list.id, 100);
    if (
      !/^[\w-]+$/.test(id) ||
      builtIns.includes(id) ||
      Object.hasOwn(Object.prototype, id)
    )
      return invalid();
    return {
      id,
      name: str(list.name, 100),
      cover: integer(list.cover, 8),
      ids: list.smart === undefined ? ids(list.ids) : [],
      ...(list.smart === undefined
        ? {}
        : { smart: readRule(list.smart) ?? invalid() }),
    };
  });
  const p = object(data.preferences);
  return {
    v: 1,
    tracks,
    lists,
    likes: ids(data.likes),
    preferences: {
      username: str(p.username, 64),
      avatar: integer(p.avatar, 8),
      theme: integer(p.theme, palettes.length - 1),
      ...(p.accent === undefined
        ? {}
        : {
            accent: p.accent === "" || isHex(p.accent) ? p.accent : invalid(),
          }),
      ...(p.glass === undefined ? {} : { glass: integer(p.glass, maxGlass) }),
      waveStyle: option(p.waveStyle, waveStyles),
      wallpaper: option(p.wallpaper, wallpapers),
      mono: option(p.mono, [true, false]),
      animated: option(p.animated, [true, false]),
    },
    ...(data.desk === undefined ? {} : { desk: validateBook(data.desk) }),
  };
}
export function snapshot(l: Library): Snapshot {
  const tracks = Object.values(l.tracks).filter(
    (t) => !t.session && !t.localFile && (t.video || bundled.has(t.id)),
  );
  const shared = new Set(tracks.map((t) => t.id));
  return validate({
    v: 1,
    tracks,
    likes: l.likes.filter((id) => shared.has(id)),
    lists: l.lists
      .filter((p) => !p.youtube)
      .map((p) => ({
        ...p,
        id: p.id === l.installedPlaylists?.test ? "test" : p.id,
        ids: p.smart ? [] : p.ids.filter((id) => shared.has(id)),
      })),
    preferences: l,
  });
}
export const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const byId = <T extends { id: string }>(records: T[]) =>
  new Map(records.map((item) => [item.id, item]));
// Keep the chosen ordering, adding missing entries next to an anchor from
// the other device. This also keeps file-only entries next to familiar songs.
function weave(order: string[], other: string[]) {
  const known = new Set(order);
  const after = new Map<string, string[]>();
  let anchor = "";
  for (const id of other) {
    if (known.has(id)) anchor = id;
    else {
      if (!after.has(anchor)) after.set(anchor, []);
      after.get(anchor)!.push(id);
    }
  }
  return [
    ...(after.get("") ?? []),
    ...order.flatMap((id) => [id, ...(after.get(id) ?? [])]),
  ];
}
function orderIds(
  base: string[],
  local: string[],
  remote: string[],
  pairing: boolean,
) {
  const b = new Set(base),
    l = new Set(local),
    r = new Set(remote);
  const shared = (id: string) => b.has(id) && l.has(id) && r.has(id);
  const before = base.filter(shared);
  const localMoved = !equal(before, local.filter(shared));
  const remoteMoved = !equal(before, remote.filter(shared));
  return remoteMoved && (!localMoved || pairing)
    ? weave(remote, local)
    : weave(local, remote);
}
function combine<T extends object>(
  base: T | undefined,
  local: T,
  remote: T,
  pairing: boolean,
): T {
  const output = { ...remote };
  for (const key of new Set([
    ...Object.keys(local),
    ...Object.keys(remote),
  ]) as Set<keyof T>) {
    if (
      !equal(local[key], base?.[key]) &&
      (!pairing || equal(remote[key], base?.[key]))
    )
      output[key] = local[key];
  }
  return output;
}

function records<T extends { id: string }>(
  old: T[],
  ours: T[],
  theirs: T[],
  reconcile: (b: T | undefined, l: T, r: T) => T,
  pairing: boolean,
) {
  const b = byId(old),
    l = byId(ours),
    r = byId(theirs);
  return orderIds([...b.keys()], [...l.keys()], [...r.keys()], pairing).flatMap(
    (id) => {
      const x = b.get(id),
        a = l.get(id),
        z = r.get(id);
      if (a && z) return [reconcile(x, a, z)];
      const only = (a ?? z)!;
      return (pairing && z) || !equal(only, x) ? [only] : [];
    },
  );
}
// A missing desk is a client which has not opted in. It must not clear
// someone else's book while saving unrelated changes to a playlist.
export function mergeBook(
  base: Book | undefined,
  local: Book | undefined,
  remote: Book | undefined,
  pairing = false,
): Book | undefined {
  if (!local || !remote) return local ?? remote;
  if (equal(base, local)) return remote;
  if (equal(base, remote) || equal(local, remote)) return local;
  const tasks = records(
    base?.board.tasks ?? [],
    local.board.tasks,
    remote.board.tasks,
    (b, l, r) => combine(b, l, r, pairing),
    pairing,
  );
  if (tasks.length > maxTasks)
    throw new Error(
      "Gộp sổ tay vượt " +
        maxTasks +
        " việc. Hãy bớt việc đã xong rồi đồng bộ lại.",
    );
  const { selected } = combine(base?.board, local.board, remote.board, pairing);
  const board = readBoard({ tasks, selected });
  let note = local.note;
  if (local.note === (base?.note ?? "")) note = remote.note;
  else if (remote.note !== (base?.note ?? "") && local.note !== remote.note) {
    // Never silently discard a simultaneous edit. A user can remove the divider
    // after reviewing both copies. Retrying the same pair must be idempotent.
    const marker = "\n\n—— Bản ghi khác ——\n\n";
    if (!local.note || remote.note.split(marker).includes(local.note))
      note = remote.note;
    else if (remote.note && !local.note.split(marker).includes(remote.note))
      note = [local.note, remote.note].sort().join(marker);
    if (note.length > maxNote)
      throw new Error(
        "Hai bản ghi chú vượt giới hạn khi gộp. Hãy tải bản sao, rút gọn ghi chú rồi thử lại.",
      );
  }
  return { board, note };
}
// Reconcile against the last successful ETag. A deletion wins over an
// untouched record. A simultaneous edit keeps the edited copy. On first
// pairing, this device must not delete anything on an existing account.
export function merge(
  base: Snapshot,
  local: Snapshot,
  remote: Snapshot,
  pairing = false,
): Snapshot {
  if (equal(local, base) && (!local.desk || remote.desk)) return remote;
  if (!pairing && equal(remote, base) && (!remote.desk || local.desk))
    return local;
  const tracks = records(
    base.tracks,
    local.tracks,
    remote.tracks,
    (b, l, r) => combine(b, l, r, pairing),
    pairing,
  );
  const valid = new Set(tracks.map((t) => t.id));
  function sequence(before: string[], a: string[], z: string[]) {
    const b = new Set(before),
      l = new Set(a),
      r = new Set(z);
    return orderIds(before, a, z, pairing).filter(
      (id) =>
        valid.has(id) && (!b.has(id) || ((pairing || l.has(id)) && r.has(id))),
    );
  }
  const lists = records(
    base.lists,
    local.lists,
    remote.lists,
    (b, l, r) => ({
      ...combine(b, l, r, pairing),
      ids: sequence(b?.ids ?? [], l.ids, r.ids),
    }),
    pairing,
  ).map((item) => ({ ...item, ids: item.ids.filter((id) => valid.has(id)) }));
  return validate({
    v: 1,
    tracks,
    lists,
    likes: sequence(base.likes, local.likes, remote.likes),
    desk: mergeBook(base.desk, local.desk, remote.desk, pairing),
    preferences: combine(
      base.preferences,
      local.preferences,
      remote.preferences,
      pairing,
    ),
  });
}

export function materialize(l: Library, data: Snapshot): Library {
  const incoming = byId(data.tracks);
  const keepFiles = (fresh: string[], old: string[]) => {
    const present = new Set(fresh);
    return weave(
      fresh,
      old.filter((id) => present.has(id) || l.tracks[id]?.localFile),
    );
  };
  const order = keepFiles([...incoming.keys()], Object.keys(l.tracks));
  const tracks: Library["tracks"] = Object.fromEntries(
    order.map((id) => {
      const item = incoming.get(id);
      return [id, item ? { ...bundled.get(id), ...item } : l.tracks[id]];
    }),
  );
  const before = byId(l.lists);
  const lists = data.lists.map((list) => {
    const id =
      list.id === "test" ? (l.installedPlaylists?.test ?? "test") : list.id;
    return {
      ...list,
      id,
      ids: list.smart ? [] : keepFiles(list.ids, before.get(id)?.ids ?? []),
    };
  });
  if (new Set(lists.map((list) => list.id)).size !== lists.length)
    return invalid();
  const view =
    builtIns.includes(l.view) || lists.some((p) => p.id === l.view)
      ? l.view
      : "library";
  return restoreBrowsing(l, {
    ...l,
    ...data.preferences,
    tracks,
    lists,
    history: l.history.filter((id) => tracks[id]),
    likes: keepFiles(data.likes, l.likes),
    view,
  });
}
