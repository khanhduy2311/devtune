import { dayKey } from "../listening.ts";

export const phases = {
  work: "Tập trung",
  short: "Nghỉ ngắn",
  long: "Nghỉ dài",
} as const;
export type Phase = keyof typeof phases;
export const completedLabel = (phase: Phase) =>
  phase === "work" ? "Đã hoàn thành phiên tập trung" : "Đã hết giờ nghỉ";
export const cycleLength = 4;
export const maxTime = 180;
export type Options = Record<Phase, number> & { auto: boolean; bell: boolean };
export const defaults: Options = {
  work: 25,
  short: 5,
  long: 15,
  auto: false,
  bell: true,
};

export type Timer = {
  settings: Options;
  phase: Phase;
  status: "idle" | "running" | "paused";
  // One absolute deadline, even if the document is backgrounded or suspended.
  end: number;
  remaining: number;
  completed: Phase | null;
  round: number;
  day: string;
  count: number;
  minutes: number;
};
export type Action =
  | { type: "start" | "pause" | "reset" | "skip" | "dismiss" }
  | { type: "phase"; phase: Phase }
  | { type: "settings"; settings: Options };

export function initialTimer(now = Date.now()): Timer {
  return {
    settings: { ...defaults },
    phase: "work",
    status: "idle",
    end: 0,
    remaining: defaults.work * 60000,
    completed: null,
    round: 0,
    day: dayKey(new Date(now)),
    count: 0,
    minutes: 0,
  };
}
function integer(v: unknown, fallback: number, min: number, max: number) {
  return typeof v === "number" &&
    Number.isSafeInteger(v) &&
    v >= min &&
    v <= max
    ? v
    : fallback;
}
const phaseOf = (v: unknown): Phase | null =>
  v === "work" || v === "short" || v === "long" ? v : null;
export function validMinutes(n: number) {
  return Number.isInteger(n) && n > 0 && n <= maxTime;
}
export function readTimer(raw: unknown, now = Date.now()): Timer {
  if (!raw || typeof raw !== "object") return initialTimer(now);
  const v = raw as Partial<Timer>;
  const options = v.settings;
  const settings: Options = {
    work: integer(options?.work, defaults.work, 1, maxTime),
    short: integer(options?.short, defaults.short, 1, maxTime),
    long: integer(options?.long, defaults.long, 1, maxTime),
    auto: options?.auto === true,
    bell: options?.bell !== false,
  };
  const phase = phaseOf(v.phase) ?? "work";
  const total = settings[phase] * 60000;
  const end = v.status === "running" ? integer(v.end, 0, 1, now + total) : 0;
  const status = end ? "running" : v.status === "paused" ? "paused" : "idle";
  return {
    settings,
    phase,
    end,
    status,
    remaining:
      status === "paused" ? integer(v.remaining, total, 1, total) : total,
    completed: status === "idle" ? phaseOf(v.completed) : null,
    round: integer(
      v.round,
      0,
      0,
      phase === "long" ? cycleLength : cycleLength - 1,
    ),
    day:
      typeof v.day === "string" && /^\d{4}-\d\d-\d\d$/.test(v.day) ? v.day : "",
    count: integer(v.count, 0, 0, 2000),
    minutes: integer(v.minutes, 0, 0, 3000),
  };
}
export function remainingMs(t: Timer, now: number) {
  return t.status === "running"
    ? Math.min(t.settings[t.phase] * 60000, Math.max(t.end - now, 0))
    : t.remaining;
}
export function displayTime(seconds: number) {
  const n = Math.max(0, Math.ceil(seconds));
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
export function todayTime(minutes: number) {
  return minutes < 60
    ? minutes + " phút"
    : Math.floor(minutes / 60) +
        " giờ" +
        (minutes % 60 ? " " + (minutes % 60) + " phút" : "");
}
function select(t: Timer, phase: Phase): Timer {
  return {
    ...t,
    phase,
    status: "idle",
    end: 0,
    remaining: t.settings[phase] * 60000,
    completed: null,
    round: t.round >= cycleLength && phase !== "long" ? 0 : t.round,
  };
}
function run(t: Timer, now: number): Timer {
  return {
    ...t,
    status: "running",
    end: now + t.remaining,
    remaining: t.settings[t.phase] * 60000,
    completed: null,
  };
}
function dated(t: Timer, at: number) {
  const day = dayKey(new Date(at));
  return day === t.day ? t : { ...t, day, minutes: 0, count: 0 };
}

// A round credits only a completed work period. A skipped interval does not
// count. Automatic cycles stop at the end of the long break, even after sleep.
export function advanceTimer(timer: Timer, now: number) {
  let t = timer;
  let elapsed: Phase | null = null;
  while (t.status === "running" && now >= t.end) {
    const at = t.end;
    elapsed = t.phase;
    t = dated(t, at);
    if (elapsed === "work") {
      t = {
        ...t,
        count: t.count + 1,
        minutes: t.minutes + t.settings.work,
        round: t.round + 1,
      };
      t = select(t, t.round >= cycleLength ? "long" : "short");
    } else {
      if (elapsed === "long") t = { ...t, round: 0 };
      t = select(t, "work");
    }
    t =
      t.settings.auto && elapsed !== "long"
        ? run(t, at)
        : { ...t, completed: elapsed };
  }
  return { timer: dated(t, now), elapsed };
}

export function actOnTimer(timer: Timer, action: Action, now: number): Timer {
  const { timer: t, elapsed } = advanceTimer(timer, now);
  // Ignore a click on the previous interval's controls exactly at its boundary.
  if (elapsed && action.type !== "settings") return t;
  switch (action.type) {
    case "start":
      return t.status === "running" ? t : run(t, now);
    case "pause":
      return t.status !== "running"
        ? t
        : { ...t, status: "paused", remaining: remainingMs(t, now), end: 0 };
    case "reset":
      return select(t, t.phase);
    case "skip":
      return select(t, t.phase === "work" ? "short" : "work");
    case "phase":
      return action.phase === t.phase ? t : select(t, action.phase);
    case "dismiss":
      return { ...t, completed: null };
    case "settings": {
      const prefs = action.settings;
      if (
        !validMinutes(prefs.work) ||
        !validMinutes(prefs.short) ||
        !validMinutes(prefs.long)
      )
        return t;
      const updated = { ...t, settings: { ...prefs } };
      return prefs[t.phase] === t.settings[t.phase]
        ? updated
        : select(updated, t.phase);
    }
  }
}
