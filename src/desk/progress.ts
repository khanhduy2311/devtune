import { dayKey, shiftDay } from "../listening.ts";

export type DayLog = {
  count: number;
  seconds: number;
  flows: number;
  flowSeconds: number;
};
export type Progress = Record<string, DayLog>;
export const emptyLog: DayLog = {
  count: 0,
  seconds: 0,
  flows: 0,
  flowSeconds: 0,
};
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value))
    return false;
  return dayKey(new Date(value + "T12:00:00")) === value;
}
export function readProgress(value: unknown): Progress {
  const result: Progress = {};
  if (!value || typeof value !== "object") return result;
  for (const [date, v] of Object.entries(value)) {
    if (!isDay(date) || !v || typeof v !== "object") continue;
    const { count, seconds, flows, flowSeconds } = v;
    if (
      [count, seconds, flows, flowSeconds].every(
        (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e9,
      ) &&
      count > 0 &&
      seconds > 0 &&
      flows <= count &&
      flowSeconds <= seconds
    )
      result[date] = { count, seconds, flows, flowSeconds };
  }
  return result;
}
export function creditDay(
  progress: Progress,
  date: string,
  seconds: number,
  flow: boolean,
): Progress {
  const previous = progress[date] ?? emptyLog;
  return {
    ...progress,
    [date]: {
      count: previous.count + 1,
      seconds: previous.seconds + seconds,
      flows: previous.flows + Number(flow),
      flowSeconds: previous.flowSeconds + (flow ? seconds : 0),
    },
  };
}
export function durationText(seconds: number) {
  const h = Math.floor(seconds / 3600),
    m = Math.floor((seconds % 3600) / 60),
    s = seconds % 60;
  return h
    ? h + " giờ" + (m ? " " + m + " phút" : "")
    : m
      ? m + " phút"
      : s
        ? s + " giây"
        : "0 phút";
}
export function lastDays(n: number, end = dayKey()) {
  return Array.from({ length: n }, (_, i) => shiftDay(end, i + 1 - n));
}
export function focusStats(progress: Progress, days: number, today = dayKey()) {
  const series = lastDays(days, today).map((day) => ({
    day,
    ...(progress[day] ?? emptyLog),
  }));
  const total = series.reduce<DayLog>(
    (t, v) => ({
      count: t.count + v.count,
      seconds: t.seconds + v.seconds,
      flows: t.flows + v.flows,
      flowSeconds: t.flowSeconds + v.flowSeconds,
    }),
    emptyLog,
  );
  const best = series.reduce((l, r) => (l.seconds > r.seconds ? l : r));
  const activeDays = series.filter((d) => d.count > 0).length;
  let streak = 0,
    day = progress[today]?.count ? today : shiftDay(today, -1);
  while (progress[day]?.count) {
    streak++;
    day = shiftDay(day, -1);
  }
  let longest = 0,
    run = 0,
    prev = "";
  for (const key of Object.keys(progress)
    .filter((d) => d <= today && progress[d]?.count)
    .sort()) {
    run = prev && shiftDay(prev, 1) === key ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = key;
  }
  return { total, best, activeDays, series, streak, longest };
}
export function statsCSV(progress: Progress) {
  return [
    "Ngày,Số phiên,Số giây,Phiên Flowtime,Giây Flowtime",
    ...Object.entries(progress)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, t]) =>
        [key, t.count, t.seconds, t.flows, t.flowSeconds].join(","),
      ),
  ].join("\r\n");
}
