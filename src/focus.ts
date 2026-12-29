import type { Track } from "./model";

export const focusPresets = [15, 25, 45, 50];
export const maxMinutes = 180;
export type FocusOptions = { minutes: number; twice: boolean; last: string };
export type FocusPlan = {
  ids: string[];
  plays: Record<string, number>;
  total: number;
  skipped: number;
  invalidEnd: boolean;
};
export type FocusSession = {
  label: string;
  options: FocusOptions;
  pool: string[];
  plan: FocusPlan;
  // Seconds heard before the last skip. Never count time spent paused or loading.
  spent: number;
};
type Step = { previous?: Step; id: string; count: number };

export const eligible = (t?: Track) =>
  !!t && Number.isFinite(t.duration) && t.duration >= 1 && t.timing !== "live";

// Bounded subset sum over whole seconds. Reserve the requested ending first.
// In a tie we prefer fewer repeats. Work backwards so a track cannot be
// reused beyond its allowed 1 or 2 appearances in the same pass.
export function planFocus(
  tracks: Track[],
  seconds: number,
  twice: boolean,
  last = "",
): FocusPlan {
  const limit = Number.isFinite(seconds)
    ? Math.min(maxMinutes * 60, Math.max(0, Math.floor(seconds)))
    : 0;
  const unique = Array.from(
    new Map(tracks.filter(Boolean).map((t) => [t.id, t])).values(),
  );
  const items = unique.filter(eligible);
  const ending = items.find((t) => t.id === last);
  const budget = limit - (ending ? Math.round(ending.duration) : 0);
  const out: FocusPlan = {
    ids: [],
    plays: {},
    total: 0,
    skipped: unique.length - items.length,
    invalidEnd: !!last && (!ending || budget < 0),
  };
  if (out.invalidEnd) return out;
  const repeats = new Uint16Array(budget + 1).fill(65535);
  const paths: Array<Step | undefined> = new Array(budget + 1);
  repeats[0] = 0;
  let reach = 0;
  for (const t of items) {
    const duration = Math.round(t.duration);
    if (t === ending || duration > budget) continue;
    const max = twice ? 2 : 1;
    for (let used = Math.min(reach, budget - duration); used >= 0; used--) {
      if (repeats[used] === 65535) continue;
      for (let count = 1; count <= max; count++) {
        const target = used + duration * count;
        if (target > budget) break;
        const extra = repeats[used] + count - 1;
        if (extra >= repeats[target]) continue;
        repeats[target] = extra;
        paths[target] = { previous: paths[used], id: t.id, count };
      }
    }
    reach = Math.min(budget, reach + duration * max);
    if (repeats[budget] === 0) break;
  }
  while (reach > 0 && repeats[reach] === 65535) reach--;
  for (let s = paths[reach]; s; s = s.previous) {
    out.ids.push(s.id);
    out.plays[s.id] = s.count;
  }
  out.ids.reverse();
  if (ending) {
    out.ids.push(ending.id);
    out.plays[ending.id] = 1;
  }
  out.total = limit - budget + reach;
  return out;
}

export function focusProgress(
  session: FocusSession,
  tracks: Record<string, Track>,
  current: string,
  round: number,
  time: number,
) {
  let done = session.spent;
  for (const id of session.plan.ids) {
    const duration = tracks[id]?.duration ?? 0;
    if (id === current) {
      done +=
        Math.max(0, round - 1) * duration +
        Math.min(duration, Math.max(0, time));
      break;
    }
    done += session.plan.plays[id] * duration;
  }
  return Math.min(
    session.spent + session.plan.total,
    Math.max(0, Math.round(done)),
  );
}

export function replanFocus(
  session: FocusSession,
  tracks: Record<string, Track>,
  current: string,
  round: number,
  time: number,
): FocusSession {
  const spent = focusProgress(session, tracks, current, round, time);
  const { options } = session;
  const played = new Set(
    session.plan.ids.slice(0, session.plan.ids.indexOf(current) + 1),
  );
  played.add(current);
  const pool = session.pool.filter((id) => !!tracks[id] && !played.has(id));
  const last = pool.includes(options.last) ? options.last : "";
  const budget = options.minutes * 60 - spent;
  return {
    ...session,
    spent,
    pool,
    plan: planFocus(
      pool.map((id) => tracks[id]),
      budget,
      options.twice,
      last,
    ),
  };
}
