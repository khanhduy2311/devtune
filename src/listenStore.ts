import { create } from "zustand";
import { storageKey } from "./account/session";
import {
  anonymous,
  credit,
  dayKey,
  measure,
  mergeJournal,
  readJournal,
  type Journal,
  type Counter,
  type Progress,
} from "./listening";

const key = storageKey("devtune-listening-v1");
type RecordBook = { enabled: boolean; generation: number; data: Journal };
const empty = (): RecordBook => ({ enabled: true, generation: 0, data: {} });
function read() {
  const raw = JSON.parse(localStorage.getItem(key) || "null");
  if (!raw) return empty();
  return {
    enabled: raw.enabled !== false,
    generation: Number.isSafeInteger(raw.generation)
      ? Number(raw.generation)
      : 0,
    data: readJournal(raw.data),
  };
}
let book = empty(),
  failed = false;
try {
  book = read();
} catch {
  failed = true;
}
export const useStats = create(() => ({ ...book, failed, today: dayKey() }));
let changes: Journal = {};
let counter: Counter | undefined;
let shown = 0,
  written = 0,
  removed = false;

// Each tab contributes just its own delta. A reset in another tab takes
// precedence over an older unflushed sample.
function reconcile() {
  if (failed) return;
  try {
    const disk = read();
    if (disk.generation !== book.generation || disk.enabled !== book.enabled) {
      changes = {};
      counter = undefined;
    }
    book = disk;
  } catch {
    failed = true;
  }
}
function show() {
  useStats.setState({
    ...book,
    failed,
    today: dayKey(),
    data: mergeJournal(book.data, changes),
  });
}
function save(next: RecordBook) {
  book = next;
  changes = {};
  try {
    localStorage.setItem(key, JSON.stringify(book));
    failed = false;
  } catch {
    failed = true;
  }
  written = Date.now();
  show();
}
export function flushStats() {
  if (removed || !Object.keys(changes).length) return;
  reconcile();
  if (!Object.keys(changes).length) return show();
  save({ ...book, data: mergeJournal(book.data, changes) });
}
export function pauseStats() {
  flushStats();
  reconcile();
  counter = undefined;
  save({ ...book, enabled: !book.enabled });
}
export function clearStats() {
  reconcile();
  counter = undefined;
  save({ ...book, data: {}, generation: book.generation + 1 });
}
export function removeAccountStats() {
  removed = true;
  counter = undefined;
  changes = {};
  localStorage.removeItem(key);
  useStats.setState({ ...empty(), enabled: false });
}
export function sampleProgress(p: Progress, temporary: boolean) {
  if (removed || !book.enabled) return;
  const { next, ms, plays } = measure(counter, p);
  counter = next;
  if (ms > 0) {
    const end = Date.now();
    credit(changes, temporary ? anonymous : p.id, end, ms, plays);
    if (end - written >= 10000 || plays || !p.playing) flushStats();
    else if (end - shown >= 1000) {
      shown = end;
      show();
    }
  }
}
export function interruptStats() {
  flushStats();
  counter = undefined;
}
function refreshDay() {
  const today = dayKey();
  if (useStats.getState().today === today) return;
  flushStats();
  book = { ...book, data: readJournal(book.data, today) };
  show();
}
window.addEventListener("pagehide", interruptStats);
window.addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  if (e.newValue === null) {
    book = empty();
    counter = undefined;
    changes = {};
  } else reconcile();
  show();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flushStats();
  else refreshDay();
});
setInterval(refreshDay, 60000);
