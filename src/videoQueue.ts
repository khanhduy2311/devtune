import type { Track } from "./model.ts";
import type { FocusSession } from "./focus.ts";

export type VideoSlot = { id: string; video: string; round: number };
export type VideoQueue = { slots: VideoSlot[]; index: number; loop: boolean };
type Playback = {
  current: string;
  queue: readonly string[];
  round: number;
  loop: boolean;
  focus?: Pick<FocusSession, "plan">;
};

// Let the official YouTube player own every consecutive video, including
// repeated rounds. A local file is a boundary between two different players.
export function videoQueue(
  p: Playback,
  tracks: Record<string, Track>,
): VideoQueue | undefined {
  if (!tracks[p.current]?.video) return;
  const ix = p.queue.indexOf(p.current);
  const loop = !!(p.loop && !p.focus && ix >= 0);
  const queue = ix < 0 ? [p.current, ...p.queue] : p.queue;
  const pivot = Math.max(0, ix);
  let start = pivot,
    end = pivot + 1;
  while (start > 0 && tracks[queue[start - 1]]?.video) start--;
  while (end < queue.length && tracks[queue[end]]?.video) end++;
  const ids = queue.slice(start, end);
  const whole = ids.length === queue.length;

  // When a mixed queue loops, the tail and head form a single run.
  if (loop && !whole && end === queue.length) {
    for (const id of queue) {
      if (!tracks[id]?.video) break;
      ids.push(id);
    }
  }
  const slots: VideoSlot[] = [];
  let index = 0;
  for (const id of ids) {
    const track = tracks[id];
    const count = p.focus?.plan.plays[id] ?? track.plays;
    const plays = Number.isInteger(count)
      ? Math.min(99, Math.max(1, count))
      : 1;
    if (id === p.current)
      index = slots.length + Math.min(plays, Math.max(1, p.round)) - 1;
    for (let round = 1; round <= plays; round++) {
      slots.push({ id, video: track.video!, round });
    }
  }
  return { slots, index, loop: loop && whole };
}
// YouTube may omit an invalid item from a supplied list. Keep the original
// repeat numbers and track IDs, and ignore unrelated or stale lists.
export function acceptedVideos(
  queue: VideoQueue,
  ids?: readonly string[],
): VideoQueue {
  if (!ids?.length || ids.length >= queue.slots.length) return queue;
  const slots: VideoSlot[] = [];
  let cursor = 0;
  for (const video of ids) {
    while (cursor < queue.slots.length && queue.slots[cursor].video !== video)
      cursor++;
    if (cursor === queue.slots.length) return queue;
    slots.push(queue.slots[cursor++]);
  }
  return { ...queue, slots, index: slots.indexOf(queue.slots[queue.index]) };
}

export function sameVideos(a: VideoQueue, b: VideoQueue) {
  return (
    a.index === b.index &&
    a.slots.length === b.slots.length &&
    a.slots.every(
      (item, i) =>
        item.id === b.slots[i].id &&
        item.video === b.slots[i].video &&
        item.round === b.slots[i].round,
    )
  );
}
