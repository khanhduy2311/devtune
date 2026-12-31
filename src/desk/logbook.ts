import type { Task } from "./board.ts";
import { durationText, isDay, type Progress } from "./progress.ts";

export type Entries = Record<string, string>;
export const journalLimit = 30000;
export function recordedDays(entries: Entries) {
  return Object.keys(entries)
    .filter((day) => isDay(day) && entries[day].trim())
    .sort()
    .reverse();
}
export function addDoneTasks(entry: string, tasks: Task[]) {
  const lines = new Set(entry.split("\n").map((line) => line.trim()));
  const items = tasks
    .filter((t) => t.done)
    .map((t) => "- [x] " + t.text)
    .filter((row) => !lines.has(row));
  return items.length
    ? [entry.trimEnd(), items.join("\n")].filter(Boolean).join("\n\n")
    : entry;
}
export function exportJournal(entries: Entries, progress: Progress) {
  return [
    "# Nhật ký DevTune",
    ...recordedDays(entries).map((day) => {
      const log = progress[day];
      const stats = log
        ? " · " + log.count + " phiên · " + durationText(log.seconds)
        : "";
      return "## " + day + stats + "\n\n" + entries[day].trim();
    }),
  ].join("\n\n");
}
