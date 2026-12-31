import { create } from "zustand";
import { account, storageKey } from "./account/session";
import { readRule, refreshLists, usesStats } from "./smart";
import { useStats } from "./listenStore";
import { persistentLibrary, retainSavedTracks } from "./account/library";
import type { FocusSession } from "./focus";
import { lookupVideo } from "./youtube";
import demo from "./demo.json" with { type: "json" };
import album from "./test-playlist.json";
import { installAlbum, linkedPlaylist } from "./published";
import {
  getIds,
  link,
  readVideos,
  shuffle,
  type Library,
  type Track,
} from "./model";
const ids = demo.map((t) => t.id);
const select = (...positions: number[]) => positions.map((i) => ids[i]);
const initial: Library = {
  wallpaper: "neon",
  loopPlaylist: true,
  tracks: Object.fromEntries(demo.map((t) => [t.id, t])),
  lists: [
    { id: "midnight", name: "Midnight Code", cover: 0, ids },
    { id: "focus", name: "Deep Focus", cover: 8, ids: select(5, 4, 0, 7) },
    { id: "chill", name: "Coffee Break", cover: 6, ids: select(6, 2, 3) },
    { id: "rain", name: "Rainy Days", cover: 1, ids: select(1, 3, 4, 5) },
  ],
  likes: select(0, 3, 5),
  history: [],
  view: "midnight",
  theme: 0,
  accent: "",
  glass: 0,
  avatar: 7,
  username: "dev_user",
  volume: 70,
  animated: true,
  waveStyle: "bars",
  mono: true,
};
export const starter: Library = account
  ? {
      ...initial,
      lists: [],
      tracks: {},
      likes: [],
      view: "library",
      username: "DevTune",
    }
  : installAlbum(initial, album);
const key = storageKey("devtune-v1");
function restore(): Library {
  try {
    const l = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(l?.lists) && l.tracks) {
      for (const list of l.lists)
        if (list.smart) list.smart = readRule(list.smart);
      return { ...starter, ...l, installedPlaylists: l.installedPlaylists };
    }
  } catch {
    /* Start in memory when storage is disabled. */
  }
  return starter;
}
export const useLib = create<Library>(() => {
  const stored = restore();
  const library = account ? stored : installAlbum(stored, album);
  const linked = linkedPlaylist(library, new URL(location.href));
  const ready = linked ? { ...library, view: linked } : library;
  if (ready !== stored || stored === starter) {
    try {
      localStorage.setItem(key, JSON.stringify(persistentLibrary(ready)));
    } catch {
      // Storage can be disabled in a private window. Keep the album in memory.
    }
  }
  return refreshLists(ready, useStats.getState().data);
});
export const lib = useLib.getState;
export function edit(change: Partial<Library>) {
  const old = lib();
  const updates = retainSavedTracks(old, change);
  if (updates.tracks || updates.lists || updates.likes || updates.history)
    useLib.setState(
      refreshLists({ ...old, ...updates }, useStats.getState().data),
    );
  else useLib.setState(updates);
}
useStats.subscribe((s, old) => {
  if (s.data === old.data && s.today === old.today) return;
  const l = lib();
  if (!l.lists.some((p) => p.smart && usesStats(p.smart))) return;
  const changed = refreshLists(l, s.data, s.today, true);
  if (changed !== l) useLib.setState(changed);
});
const l = lib(),
  first = getIds(l, l.view).length ? l.view : "library";
type Player = {
  focus?: FocusSession;
  sleepUntil?: number;
  waiting?: boolean;
  needsGesture?: boolean;
  videoRetry?: number;
  current: string;
  queue: string[];
  source: string;
  round: number;
  playing: boolean;
  loading: boolean;
  loop: boolean;
  random: boolean;
  error: string;
  message: string;
  token: number;
  time: number;
};
export const usePlayer = create<Player>(() => ({
  current: getIds(l, first)[0] || "",
  queue: getIds(l, first),
  source: first,
  round: 1,
  playing: false,
  loading: false,
  loop: l.loopPlaylist,
  random: false,
  error: "",
  message: "",
  token: 0,
  time: 0,
}));
export const state = usePlayer.getState,
  patch = usePlayer.setState;
let timeout: number;
export function toast(message: string) {
  patch({ message });
  window.clearTimeout(timeout);
  timeout = window.setTimeout(() => patch({ message: "" }), 3600);
}
useLib.subscribe((data, old) => {
  try {
    localStorage.setItem(key, JSON.stringify(persistentLibrary(data)));
  } catch {
    toast("Không thể lưu thay đổi vào trình duyệt.");
  }
  const p = state();
  if (
    !p.focus &&
    p.source !== "history" &&
    (data.tracks !== old.tracks ||
      data.lists !== old.lists ||
      data.likes !== old.likes)
  ) {
    // A smart list may drop the song just started or reshuffle when a like
    // changes. Keep this run stable and take fresh results on the next start.
    if (
      p.token &&
      data.lists.some((list) => list.id === p.source && list.smart)
    ) {
      const queue = p.queue.filter(
        (id) => data.tracks[id] && !data.tracks[id].session,
      );
      if (queue.length !== p.queue.length) patch({ queue });
      return;
    }
    const ids = getIds(data, p.source);
    if (getIds(old, p.source).join() === ids.join()) return;
    const queue = p.random
      ? [
          ...p.queue.filter((id) => ids.includes(id)),
          ...shuffle(ids.filter((id) => !p.queue.includes(id))),
        ]
      : ids;

    patch({ queue });
  }
});
export function updateTrack(id: string, changes: Partial<Track>) {
  const tracks = lib().tracks;
  if (tracks[id])
    edit({ tracks: { ...tracks, [id]: { ...tracks[id], ...changes } } });
  if (
    !state().focus &&
    id === state().current &&
    changes.plays &&
    changes.plays < state().round
  )
    patch({ round: changes.plays });
}
export function like(id: string) {
  const { likes } = lib();
  edit({
    likes: likes.includes(id) ? likes.filter((k) => k !== id) : [id, ...likes],
  });
}
const fetching = new Set<string>();
export async function metadata(id: string) {
  const video = lib().tracks[id]?.video;
  if (!video || fetching.has(id)) return;
  fetching.add(id);
  if (lib().tracks[id].timing === "unavailable")
    updateTrack(id, { timing: undefined });
  const duration = lookupVideo(video).then((info) => {
    const t = lib().tracks[id];
    if (!t || t.video !== video) return;
    if (info?.live) updateTrack(id, { duration: 0, timing: "live" });
    else if (info?.duration)
      updateTrack(id, { duration: info.duration, timing: undefined });
    else if (!t.duration && t.timing !== "live")
      updateTrack(id, { timing: "unavailable" });
    if (info?.title && !t.custom && t.title.startsWith("YouTube · "))
      updateTrack(id, { title: info.title, author: info.author || t.author });
  });
  try {
    const response = await fetch(
      "https://www.youtube.com/oembed?format=json&url=" +
        encodeURIComponent(link(video)),
      { signal: AbortSignal.timeout(9000) },
    );
    if (!response.ok) return;
    const data = await response.json();
    if (!lib().tracks[id]?.custom && data.title)
      updateTrack(id, {
        title: data.title,
        author: data.author_name || "YouTube",
      });
  } catch {
    /* The IFrame API also supplies a channel and title in most cases. */
  } finally {
    await duration;
    fetching.delete(id);
  }
}
export function fillMissingTimes() {
  queueMetadata(Object.keys(lib().tracks));
}
export function queueMetadata(ids: string[]) {
  const pending = ids.filter((id) => {
    const t = lib().tracks[id];
    return t?.video && !t.duration && t.timing !== "live" && !t.session;
  });
  async function worker() {
    while (pending.length) await metadata(pending.shift()!);
  }
  for (let i = 0; i < 3; i++) void worker();
}
export function addLinks(text: string, target: string) {
  const parsed = readVideos(text);
  const l = lib(),
    list = l.lists.find((x) => x.id === target);
  const ids = parsed.ids
    .map((v) => "yt-" + v)
    .filter((id) =>
      list ? !list.ids.includes(id) : !l.tracks[id] || l.tracks[id].session,
    );
  if (!ids.length) {
    toast(
      parsed.ids.length
        ? "Bài hát đã có trong danh sách."
        : "Hãy dán link video YouTube hợp lệ.",
    );
    return false;
  }
  insertTracks(
    ids.map(
      (id) =>
        l.tracks[id] ?? {
          id,
          video: id.slice(3),
          title: "YouTube · " + id.slice(3),
          author: "YouTube",
          duration: 0,
          cover: 7,
          plays: 1,
        },
    ),
    target,
  );
  const rest =
    parsed.invalid + parsed.duplicates + parsed.ids.length - ids.length;
  toast(
    "Đã thêm " +
      ids.length +
      " bài" +
      (rest ? " · Bỏ qua " + rest + " mục trùng hoặc không hợp lệ" : ""),
  );
  queueMetadata(ids);
  return true;
}

export function insertTracks(batch: Track[], target: string) {
  if (!batch.length) return;
  const l = lib();
  const tracks = { ...l.tracks };
  const ids = batch.map((t) => t.id);
  // The library shows newest entries first. Keep each batch in input order.
  for (const track of batch.slice().reverse()) {
    const { session: _, ...saved } = track;
    if (track.session) delete tracks[track.id];
    tracks[track.id] = saved;
  }
  edit({
    tracks,
    lists: l.lists.map((x) =>
      x.id === target ? { ...x, ids: [...ids, ...x.ids] } : x,
    ),
  });
  const player = state();
  const source = l.lists.some((list) => list.id === target)
    ? target
    : "library";
  if (!player.current || (!player.token && !player.playing && !player.time))
    patch({
      current: ids[0],
      queue: getIds(lib(), source),
      source,
      random: false,
      round: 1,
      token: 0,
    });
}
