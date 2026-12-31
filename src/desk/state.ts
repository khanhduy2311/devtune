import type { Book } from "../sync/snapshot";
import { create } from "zustand";
import { account, storageKey } from "../account/session";
import { toast } from "../store";
import {
  readBoard,
  readScene,
  editBoard,
  maxNote,
  type Scene,
  type TaskAction,
  type Removed,
} from "./board";
import {
  actOnTimer,
  advanceTimer,
  completedLabel,
  clockName,
  clockMinutes,
  clockSeconds,
  countingUp,
  flowTime,
  readTimer,
  type Action,
  type Timer,
} from "./timer";

const keys = {
  timer: storageKey("devtune-desk-timer-v1"),
  tasks: storageKey("devtune-desk-tasks-v1"),
  note: storageKey("devtune-desk-note-v1"),
  scene: storageKey("devtune-desk-scene-v1"),
  sharing: storageKey("devtune-desk-sharing-v1"),
};
type Area = keyof typeof keys;
const failures = new Set<Area>();
export const useDeskWarning = create(() => ({ failed: false }));
function report(area: Area, failed: boolean) {
  if (failed) failures.add(area);
  else failures.delete(area);
  if (useDeskWarning.getState().failed !== !!failures.size)
    useDeskWarning.setState({ failed: !!failures.size });
}
function load(area: Area) {
  try {
    return JSON.parse(localStorage.getItem(keys[area]) ?? "null") as unknown;
  } catch {
    report(area, true);
    return null;
  }
}
let removed = false,
  warned = false;
function save(area: Area, value: unknown) {
  if (removed) return;
  try {
    localStorage.setItem(keys[area], JSON.stringify(value));
    report(area, false);
  } catch {
    report(area, true);
    if (!warned) {
      warned = true;
      toast("Trình duyệt chưa lưu được Focus. Hãy tải bản sao trong Ghi chú.");
    }
  }
}

function getNote() {
  const value = load("note");
  return typeof value === "string" ? value.slice(0, maxNote) : "";
}
export const useBoard = create(() => ({
  board: readBoard(load("tasks")),
  note: getNote(),
  undo: [] as Removed,
  scene: readScene(load("scene")),
}));
export const useSharing = create(() => ({ enabled: load("sharing") === true }));
export function shareBook(enabled: boolean) {
  if (enabled) save("sharing", true);
  else
    try {
      localStorage.removeItem(keys.sharing);
      report("sharing", false);
    } catch {
      report("sharing", true);
    }
  useSharing.setState({ enabled });
}
export function currentBook(): Book {
  const { board, note } = useBoard.getState();
  return { board: readBoard(board), note };
}
export function receiveBook(book: Book) {
  const current = currentBook();
  const changed = JSON.stringify(current.board) !== JSON.stringify(book.board);
  if (!changed && book.note === current.note) return;
  if (changed) save("tasks", book.board);
  if (book.note !== current.note) save("note", book.note);
  useBoard.setState(changed ? { ...book, undo: [] } : { note: book.note });
}
export function changeNote(value: string) {
  const note = value.slice(0, maxNote);
  useBoard.setState({ note });
  save("note", note);
}
export function changeScene(scene: Scene) {
  useBoard.setState({ scene });
  save("scene", scene);
}
export function changeTasks(action: TaskAction) {
  const state = useBoard.getState();
  const board = editBoard(state.board, action);
  if (state.board === board) return false;
  let undo = state.undo;
  if (action.type === "delete" || action.type === "clear") {
    undo = state.board.tasks.flatMap((task, index) =>
      (action.type === "delete" ? task.id === action.id : task.done)
        ? [{ task, index }]
        : [],
    );
  } else if (action.type === "restore") {
    undo = undo.filter(
      ({ task }) => !board.tasks.some((t) => t.id === task.id),
    );
  }
  useBoard.setState({ board, undo });
  save("tasks", board);
  return true;
}

// Prime this simple notification sound only after a user gesture. A browser
// that disallows audio still gets the visible completion state and tab title.
let bell: AudioContext | undefined;
function unlockBell() {
  try {
    if (!window.AudioContext) return;
    bell ??= new AudioContext();
    if (bell.state !== "running") void bell.resume().catch(() => {});
  } catch {
    /* The clock works independently from audio playback. */
  }
}
function ring() {
  const ctx = bell;
  if (!ctx || ctx.state !== "running") return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  osc.type = "sine";
  osc.frequency.value = 784;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
  osc.connect(gain).connect(ctx.destination);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(now);
  osc.stop(now + 1.4);
}

const snapshot = (timer: Timer, now = Date.now()) => ({
  timer,
  seconds: clockSeconds(timer, now),
});
export const useDeskClock = create(() => snapshot(readTimer(load("timer"))));
let wake: number | undefined;

function schedule(timer: Timer) {
  window.clearTimeout(wake);
  if (removed) return;
  const now = Date.now();
  const delay =
    timer.status === "running"
      ? countingUp(timer)
        ? 1000 - (flowTime(timer, now) % 1000)
        : Math.max(0, ((timer.end - now - 1) % 1000) + 1)
      : new Date(now).setHours(24, 0, 0, 0) - now;
  wake = window.setTimeout(() => refresh(), Math.max(25, delay + 8));
}
function refresh(sync = false, action?: Action) {
  if (removed) return;
  const old = useDeskClock.getState();
  const now = Date.now();
  const expired =
    old.timer.status === "running" &&
    !countingUp(old.timer) &&
    old.timer.end <= now;
  // Resolve cross-tab edits before a clock transition. A completed period is
  // credited once by its original deadline, never once per open tab.
  const readDisk = !failures.has("timer") && (sync || expired || !!action);
  const raw = readDisk ? load("timer") : undefined;
  const current =
    readDisk && !failures.has("timer") ? readTimer(raw, now) : old.timer;
  const step = advanceTimer(current, now);
  const next = action ? actOnTimer(current, action, now) : step.timer;
  if (next !== current) save("timer", next);
  const value = snapshot(next, now);
  if (next !== old.timer || value.seconds !== old.seconds)
    useDeskClock.setState(value);
  schedule(next);
  if (step.elapsed && expired) {
    if (next.settings.bell) ring();
    toast(
      completedLabel(step.elapsed) +
        " · " +
        clockName(next) +
        (countingUp(next) ? "" : " " + clockMinutes(next) + " phút"),
    );
  }
}

export function timerAction(action: Action) {
  if (
    (action.type === "start" && useDeskClock.getState().timer.settings.bell) ||
    (action.type === "settings" && action.settings.bell)
  )
    unlockBell();
  refresh(false, action);
}
export function forgetDesk() {
  removed = true;
  useSharing.setState({ enabled: false });
  window.clearTimeout(wake);
  for (const key of Object.values(keys)) localStorage.removeItem(key);
  if (account)
    for (const key of Object.keys(localStorage)) {
      if (
        (key.startsWith("devtune-focus-") || key.startsWith("devtune-desk-")) &&
        key.endsWith(":" + account.id)
      )
        localStorage.removeItem(key);
    }
  useBoard.setState({
    note: "",
    board: readBoard(null),
    undo: [],
    scene: "studio",
  });
  useDeskClock.setState(snapshot(readTimer(null)));
}
window.addEventListener("storage", (e) => {
  if (removed || e.storageArea !== localStorage) return;
  if (!e.key || e.key === keys.timer) refresh(true);
  if (!e.key || e.key === keys.tasks)
    useBoard.setState({ board: readBoard(load("tasks")), undo: [] });
  if (!e.key || e.key === keys.note) useBoard.setState({ note: getNote() });
  if (!e.key || e.key === keys.sharing)
    useSharing.setState({ enabled: load("sharing") === true });
  if (!e.key || e.key === keys.scene)
    useBoard.setState({ scene: readScene(load("scene")) });
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh(true);
});
window.addEventListener("pageshow", () => refresh(true));
refresh();
