import type { Rule } from "./smart.ts";

export type Track = {
  id: string;
  title: string;
  author: string;
  duration: number;
  cover: number;
  plays: number;
  filename?: string;
  localFile?: boolean;
  peaks?: number[];
  video?: string;
  timing?: "live" | "unavailable";
  custom?: boolean;
  genre?: Rule["genre"];
  mood?: Rule["mood"];
  /** Loaded from the authenticated catalog and discarded with this tab. */
  session?: boolean;
};
export type List = {
  id: string;
  name: string;
  cover: number;
  ids: string[];
  youtube?: string;
  smart?: Rule;
};
export const waveStyles = ["bars", "ribbon", "pixel"] as const;
export type WaveStyle = (typeof waveStyles)[number];
export const wallpapers = ["neon", "rain", "auto", "still"] as const;
export type Wallpaper = (typeof wallpapers)[number];
export type Library = {
  wallpaper: Wallpaper;
  loopPlaylist: boolean;
  tracks: Record<string, Track>;
  lists: List[];
  /** Published slug to local playlist ID. Keep the marker even after deletion. */
  installedPlaylists?: Record<string, string>;
  likes: string[];
  history: string[];
  view: string;
  username: string;
  avatar: number;
  theme: number;
  accent?: string;
  glass?: number;
  animated: boolean;
  waveStyle: WaveStyle;
  volume: number;
  mono: boolean;
};
export function readVideos(value: string) {
  const ids = new Set<string>();
  let invalid = 0,
    duplicates = 0;
  for (const part of value
    .trim()
    .split(/[\s,;<>]+/)
    .filter(Boolean)) {
    try {
      const url = new URL(
        /^https?:\/\//i.test(part) ? part : "https://" + part,
      );
      const host = url.hostname.replace(/^(www\.|music\.|m\.)/, "");
      const [prefix, rest] = url.pathname.split("/").slice(1);
      let id: string | null = null;
      if (host === "youtu.be") id = prefix;
      if (host === "youtube.com" || host === "youtube-nocookie.com") {
        if (prefix === "watch") id = url.searchParams.get("v");
        else if (["embed", "shorts", "live", "v"].includes(prefix)) id = rest;
      }
      if (!id || !/^[-\w]{11}$/.test(id)) {
        invalid++;
        continue;
      }
      if (ids.has(id)) duplicates++;
      ids.add(id);
    } catch {
      invalid++;
    }
  }
  return { ids: [...ids], invalid, duplicates };
}
export function getIds(l: Library, id: string) {
  if (id === "likes") return l.likes;
  if (id === "history") return l.history;
  if (id === "library")
    return Object.keys(l.tracks)
      .filter((k) => !l.tracks[k].session)
      .reverse();
  return l.lists.find((p) => p.id === id)?.ids ?? [];
}
/** Store the visible order, including a sort applied before an arrow click. */
export function reorder(
  l: Library,
  visible: readonly string[],
  index: number,
  delta: -1 | 1,
): Partial<Library> | null {
  const dest = index + delta;
  if (
    l.view === "history" ||
    l.lists.some((p) => p.id === l.view && p.smart) ||
    !visible[index] ||
    !visible[dest]
  )
    return null;
  const ids = [...visible];
  [ids[index], ids[dest]] = [ids[dest], ids[index]];
  if (l.view === "likes") return { likes: ids };
  if (l.view === "library") {
    // Library order is newest first, i.e. the reverse of insertion order.
    return {
      tracks: Object.fromEntries(
        [
          ...ids.reverse(),
          ...Object.keys(l.tracks).filter((k) => l.tracks[k].session),
        ].map((id) => [id, l.tracks[id]]),
      ),
    };
  }
  return { lists: l.lists.map((p) => (p.id === l.view ? { ...p, ids } : p)) };
}
export function afterEnd(
  round: number,
  plays: number,
  last: boolean,
  loop: boolean,
) {
  if (round < plays) return "again";
  if (!last || loop) return "next";
  return "stop";
}
/** Never retry a broken playlist indefinitely, even when loop is enabled. */
export function nextAvailable(
  queue: readonly string[],
  current: string,
  loop: boolean,
  unavailable: ReadonlySet<string>,
  tracks: Record<string, Track>,
) {
  const start = queue.indexOf(current) + 1;
  const end = loop && start ? queue.length + start - 1 : queue.length;
  for (let cursor = start; cursor < end; cursor++) {
    const id = queue[cursor % queue.length];
    if (id !== current && tracks[id] && !unavailable.has(id)) return id;
  }
}
export function shuffle(ids: string[], pin?: string) {
  const order = ids.filter((i) => i !== pin);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return pin ? [pin, ...order] : order;
}
export const clock = (n: number) =>
  [
    ...(n >= 3600 ? [Math.floor(n / 3600)] : []),
    Math.floor(n / 60) % 60,
    Math.floor(n) % 60,
  ]
    .map((x, i) => (i ? String(x).padStart(2, "0") : x))
    .join(":");
export function playlistTime(tracks: Track[]) {
  let total = 0,
    withRepeats = 0,
    missing = 0,
    live = 0,
    pending = 0;
  for (const track of tracks) {
    if (track.timing === "live") live++;
    else if (!track.duration) {
      if (track.timing === "unavailable") missing++;
      else pending++;
    } else {
      total += track.duration;
      withRepeats += track.duration * track.plays;
    }
  }
  return { total, withRepeats, missing, live, pending };
}
export const norm = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
export const link = (id: string) => "https://www.youtube.com/watch?v=" + id;
