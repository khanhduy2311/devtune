import type { Track } from "./model.ts";

// Aggregate by local calendar day. No song titles or precise event timestamps
// go into the journal. A transient YouTube preview contributes only to totals.
export type Count = [ms: number, listens: number];
export type Journal = Record<string, Record<string, Count>>;
export const anonymous = "_";
export const retention = 365;
export const pad = (n: number) => String(n).padStart(2, "0");
export function dayKey(d = new Date()) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
export function shiftDay(key: string, by: number) {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + by);
  return dayKey(d);
}
export function readJournal(raw: unknown, today = dayKey()): Journal {
  const out: Journal = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const first = shiftDay(today, 1 - retention);
  for (const [day, rows] of Object.entries(raw)) {
    if (
      day < first ||
      day > today ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      shiftDay(day, 0) !== day ||
      !rows ||
      typeof rows !== "object"
    )
      continue;
    for (const [id, count] of Object.entries(rows)) {
      if (
        (id !== anonymous && !/^(?:demo|file|yt)-[\w-]{1,100}$/.test(id)) ||
        !Array.isArray(count) ||
        count.length !== 2 ||
        !count.every((n) => Number.isSafeInteger(n) && n >= 0) ||
        count[0] > 1e10 ||
        count[1] > 1e6
      )
        continue;
      (out[day] ??= {})[id] = [count[0], count[1]];
    }
  }
  return out;
}
export function addCount(
  data: Journal,
  day: string,
  id: string,
  ms: number,
  plays: number,
) {
  const rows = (data[day] ??= {});
  const old = rows[id] ?? [0, 0];
  rows[id] = [old[0] + ms, old[1] + plays];
}
export function mergeJournal(base: Journal, changes: Journal): Journal {
  const result = { ...base };
  for (const [day, rows] of Object.entries(changes)) {
    result[day] = { ...result[day] };
    for (const [id, [ms, plays]] of Object.entries(rows))
      addCount(result, day, id, ms, plays);
  }
  return result;
}
export function credit(
  data: Journal,
  id: string,
  end: number,
  ms: number,
  plays: number,
) {
  // Intervals are half open. A sample ending exactly at midnight belongs
  // entirely to the previous day. Local midnights can be 23 or 25 hours apart.
  while (ms > 0) {
    const date = new Date(end - 1);
    const day = dayKey(date);
    const part = Math.min(ms, end - date.setHours(0, 0, 0, 0));
    addCount(data, day, id, part, plays);
    end -= part;
    ms -= part;
    plays = 0;
  }
}
export type Progress = {
  id: string;
  token: number;
  round: number;
  playing: boolean;
  pos: number;
  now: number;
  duration: number;
  rate?: number;
};
export type Counter = { point: Progress; listened: number; qualified: boolean };
export function measure(before: Counter | undefined, p: Progress) {
  const prev = before?.point;
  const same =
    before &&
    prev &&
    prev.id === p.id &&
    prev.token === p.token &&
    prev.round === p.round;
  const next: Counter = {
    point: p,
    listened: same ? before.listened : 0,
    qualified: same ? before.qualified : false,
  };
  let ms = 0;
  if (
    same &&
    prev.playing &&
    Number.isFinite(prev.pos) &&
    Number.isFinite(p.pos)
  ) {
    const wall = p.now - prev.now;
    const progressed = ((p.pos - prev.pos) * 1000) / (p.rate || 1);
    // Count the overlap of elapsed and advancing media time. Seeking is
    // discontinuous. Pauses, stalled media and rewinds add no listening time.
    if (wall > 0 && progressed > 0 && progressed <= wall + 1250)
      ms = Math.max(0, Math.round(Math.min(progressed, wall)));
  }
  next.listened += ms;
  const threshold = p.duration > 0 ? Math.min(10000, p.duration * 500) : 10000;
  const plays = ms > 0 && !next.qualified && next.listened >= threshold ? 1 : 0;
  if (plays) next.qualified = true;
  return { next, ms, plays };
}
export type Activity = { ms: number; listens: number; last: string };
export function activityIndex(data: Journal, first = "", last = dayKey()) {
  const out = new Map<string, Activity>();
  for (const [day, rows] of Object.entries(data)) {
    if (day < first || day > last) continue;
    for (const [id, [ms, listens]] of Object.entries(rows)) {
      const item = out.get(id) ?? { ms: 0, listens: 0, last: "" };
      item.ms += ms;
      item.listens += listens;
      if (day > item.last) item.last = day;
      out.set(id, item);
    }
  }
  return out;
}
export const artistOf = (t: Track) =>
  t.filename ? t.author.split(" · ")[0] : t.author;
export function report(
  data: Journal,
  tracks: Record<string, Track>,
  likes: string[],
  today: string,
  span: number,
) {
  const first = shiftDay(today, 1 - span);
  const totals = new Map<string, Count>();
  for (const [day, rows] of Object.entries(data)) {
    let ms = 0,
      plays = 0;
    for (const [time, n] of Object.values(rows)) {
      ms += time;
      plays += n;
    }
    if (ms > 0) totals.set(day, [ms, plays]);
  }
  const days = Array.from({ length: span }, (_, i) => {
    const day = shiftDay(first, i);
    const [ms, plays] = totals.get(day) ?? [0, 0];
    return { day, ms, plays };
  });
  const index = activityIndex(data, first, today);
  const songs = [...index]
    .flatMap(([id, item]) =>
      id !== anonymous && tracks[id] && !tracks[id].session && item.ms > 0
        ? [{ ...item, track: tracks[id] }]
        : [],
    )
    .sort(
      (a, b) =>
        b.ms - a.ms ||
        b.listens - a.listens ||
        a.track.title.localeCompare(b.track.title, "vi"),
    );
  const artists = new Map<
    string,
    { name: string; ms: number; listens: number; count: number }
  >();
  const liked = new Set(likes);
  let favorites = 0,
    likedTime = 0;
  for (const { track, ms, listens } of songs) {
    const name = artistOf(track);
    const key = name.toLocaleLowerCase();
    const row = artists.get(key) ?? { name, ms: 0, listens: 0, count: 0 };
    row.ms += ms;
    row.listens += listens;
    row.count++;
    artists.set(key, row);
    if (liked.has(track.id)) {
      favorites++;
      likedTime += ms;
    }
  }
  let streak = 0;
  let cursor = totals.has(today) ? today : shiftDay(today, -1);
  while (totals.has(cursor)) {
    streak++;
    cursor = shiftDay(cursor, -1);
  }
  return {
    songs,
    artists: [...artists.values()].sort(
      (a, b) => b.ms - a.ms || b.count - a.count,
    ),
    favorites,
    likedTime,
    days,
    totals,
    streak,
    active: days.filter((d) => d.ms > 0).length,
    ms: days.reduce((n, d) => n + d.ms, 0),
    plays: days.reduce((n, d) => n + d.plays, 0),
  };
}
export function formatListening(ms: number) {
  const secs = Math.floor(ms / 1000);
  if (!secs) return ms ? "<1 giây" : "0 phút";
  if (secs < 60) return secs + " giây";
  if (secs < 3600)
    return (
      Math.floor(secs / 60) +
      " phút" +
      (secs % 60 ? " " + (secs % 60) + "s" : "")
    );
  return (
    Math.floor(secs / 3600) +
    " giờ " +
    pad(Math.floor(secs / 60) % 60) +
    " phút"
  );
}
