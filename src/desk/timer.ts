import { creditDay, readProgress, isDay, type Progress } from "./progress.ts";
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
  flow: boolean;
  started: number;
  flowRest: number;
  progress: Progress;
  // A single undated count preserves plant growth when clearing analytics.
  gardenOffset: number;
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
  | {
      type:
        | "start"
        | "pause"
        | "reset"
        | "skip"
        | "dismiss"
        | "flow"
        | "finish"
        | "clearHistory";
    }
  | { type: "phase"; phase: Phase }
  | { type: "settings"; settings: Options };

export function initialTimer(now = Date.now()): Timer {
  return {
    flow: false,
    started: 0,
    flowRest: 0,
    progress: {},
    gardenOffset: 0,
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
  const flow = v.flow === true && phase !== "long";
  const flowRest =
    flow && phase === "short" ? integer(v.flowRest, 5, 1, 30) : 0;
  const rising = flow && phase === "work";
  const total = (flowRest || settings[phase]) * 60000;
  const started =
    rising && v.status === "running" ? integer(v.started, 0, 1, now) : 0;
  const day = isDay(v.day) ? v.day : "";
  const count = integer(v.count, 0, 0, 100000);
  const minutes = integer(v.minutes, 0, 0, 1e7);
  const progress = readProgress(v.progress);
  if (v.progress === undefined && day && count && minutes)
    progress[day] = { count, seconds: minutes * 60, flows: 0, flowSeconds: 0 };

  const end =
    !rising && v.status === "running" ? integer(v.end, 0, 1, now + total) : 0;
  const status =
    end || started ? "running" : v.status === "paused" ? "paused" : "idle";
  return {
    settings,
    flow,
    flowRest,
    started,
    progress,
    gardenOffset: integer(v.gardenOffset, 0, 0, Number.MAX_SAFE_INTEGER),
    phase,
    end,
    status,
    remaining: rising
      ? status === "idle"
        ? 0
        : integer(v.remaining, 0, 0, now)
      : status === "paused"
        ? integer(v.remaining, total, 1, total)
        : total,
    completed: status === "idle" ? phaseOf(v.completed) : null,
    round: integer(
      v.round,
      0,
      0,
      phase === "long" ? cycleLength : cycleLength - 1,
    ),
    day,
    count,
    minutes,
  };
}
export const countingUp = (t: Timer) => t.flow && t.phase === "work";
export const clockName = (t: Timer) =>
  t.flow ? (countingUp(t) ? "Flowtime" : "Nghỉ Flowtime") : phases[t.phase];
export const flowBreak = (seconds: number) =>
  Math.min(30, Math.max(1, Math.round(seconds / 300)));
export const clockMinutes = (t: Timer) => t.flowRest || t.settings[t.phase];
export function flowTime(t: Timer, now: number) {
  return (
    t.remaining + (t.status === "running" ? Math.max(0, now - t.started) : 0)
  );
}
export function clockSeconds(t: Timer, now: number) {
  return countingUp(t)
    ? Math.floor(flowTime(t, now) / 1000)
    : Math.ceil(remainingMs(t, now) / 1000);
}
export function remainingMs(t: Timer, now: number) {
  return t.status === "running"
    ? Math.min(clockMinutes(t) * 60000, Math.max(t.end - now, 0))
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
    flow: false,
    started: 0,
    flowRest: 0,
    status: "idle",
    end: 0,
    remaining: t.settings[phase] * 60000,
    completed: null,
    round: t.round >= cycleLength && phase !== "long" ? 0 : t.round,
  };
}
function freshFlow(t: Timer): Timer {
  return { ...select(t, "work"), flow: true, remaining: 0 };
}
function credit(t: Timer, seconds: number, flow: boolean): Timer {
  const progress = creditDay(t.progress, t.day, seconds, flow);
  return {
    ...t,
    progress,
    count: progress[t.day].count,
    minutes: Math.floor(progress[t.day].seconds / 60),
  };
}
function run(t: Timer, now: number): Timer {
  if (countingUp(t))
    return { ...t, status: "running", started: now, completed: null };
  return {
    ...t,
    status: "running",
    end: now + t.remaining,
    remaining: clockMinutes(t) * 60000,
    completed: null,
  };
}
function dated(t: Timer, at: number) {
  const day = dayKey(new Date(at));
  return day === t.day
    ? t
    : {
        ...t,
        day,
        minutes: Math.floor((t.progress[day]?.seconds ?? 0) / 60),
        count: t.progress[day]?.count ?? 0,
      };
}

// A round credits only a completed work period. A skipped interval does not
// count. Automatic cycles stop at the end of the long break, even after sleep.
export function advanceTimer(timer: Timer, now: number) {
  let t = timer;
  let elapsed: Phase | null = null;
  while (t.status === "running" && !countingUp(t) && now >= t.end) {
    const at = t.end;
    elapsed = t.phase;
    t = dated(t, at);
    if (t.flow) {
      t = { ...freshFlow(t), completed: "short" };
      break;
    }
    if (elapsed === "work") {
      t = { ...credit(t, t.settings.work * 60, false), round: t.round + 1 };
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
    case "clearHistory":
      return {
        ...t,
        count: 0,
        minutes: 0,
        progress: {},
        gardenOffset:
          t.gardenOffset +
          Object.values(t.progress).reduce((n, d) => n + d.count, 0),
      };
    case "flow":
      return freshFlow(t);
    case "finish": {
      if (!countingUp(t) || t.status === "idle") return t;
      const seconds = Math.floor(flowTime(t, now) / 1000);
      if (seconds < 1) return t;
      const flowRest = flowBreak(seconds);
      return {
        ...select(credit(t, seconds, true), "short"),
        flow: true,
        flowRest,
        remaining: flowRest * 60000,
        completed: "work",
      };
    }
    case "start":
      return t.status === "running" ? t : run(t, now);
    case "pause":
      if (countingUp(t) && t.status === "running")
        return {
          ...t,
          status: "paused",
          remaining: flowTime(t, now),
          started: 0,
        };
      return t.status !== "running"
        ? t
        : { ...t, status: "paused", remaining: remainingMs(t, now), end: 0 };
    case "reset":
      if (t.flow)
        return countingUp(t)
          ? freshFlow(t)
          : {
              ...t,
              status: "idle",
              end: 0,
              remaining: t.flowRest * 60000,
              completed: null,
            };
      return select(t, t.phase);
    case "skip":
      if (t.flow) return freshFlow(t);
      return select(t, t.phase === "work" ? "short" : "work");
    case "phase":
      return !t.flow && action.phase === t.phase ? t : select(t, action.phase);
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
      return t.flow || prefs[t.phase] === t.settings[t.phase]
        ? updated
        : select(updated, t.phase);
    }
  }
}
