import test from "node:test";
import assert from "node:assert/strict";
import {
  initialTimer,
  readTimer,
  advanceTimer,
  actOnTimer,
  remainingMs,
  displayTime,
  todayTime,
  defaults,
  validMinutes,
} from "../src/desk/timer.ts";
import {
  readBoard,
  editBoard,
  goal,
  boardText,
  maxLabel,
  maxTasks,
  readScene,
} from "../src/desk/board.ts";

const min = 60_000;
const zero = new Date(2026, 10, 19, 8, 0).getTime();
const start = (timer = initialTimer(zero), now = zero) =>
  actOnTimer(timer, { type: "start" }, now);
const restored = (timer, now) =>
  readTimer(JSON.parse(JSON.stringify(timer)), now);
const set = (t, prefs, at = zero) =>
  actOnTimer(
    t,
    { type: "settings", settings: { ...t.settings, ...prefs } },
    at,
  );

test("pause and resume keep leftover milliseconds through reloads", () => {
  const running = start();
  const paused = actOnTimer(running, { type: "pause" }, zero + 48460);
  assert.equal(paused.status, "paused");
  assert.equal(remainingMs(paused, zero + 10 * min), 25 * min - 48460);
  const resumed = start(restored(paused, zero + 20 * min), zero + 20 * min);
  assert.equal(resumed.end, zero + 45 * min - 48460);
  assert.deepEqual(restored(resumed, resumed.end - 1), resumed);
  assert.equal(advanceTimer(resumed, resumed.end - 1).elapsed, null);
  assert.equal(advanceTimer(resumed, resumed.end).elapsed, "work");
  assert.equal(
    displayTime(remainingMs(resumed, resumed.end - 1) / 1000),
    "00:01",
  );
  assert.equal(displayTime(0), "00:00");
  assert.equal(displayTime(180 * 60), "180:00");
  assert.equal(todayTime(135), "2 giờ 15 phút");
});

test("a manual clock stops at the upcoming break even after a long absence", () => {
  const running = start();
  const { timer, elapsed } = advanceTimer(
    restored(running, zero + 155 * min),
    zero + 155 * min,
  );
  assert.equal(elapsed, "work");
  assert.deepEqual(
    [timer.phase, timer.status, timer.remaining, timer.completed],
    ["short", "idle", 5 * min, "work"],
  );
  assert.deepEqual([timer.count, timer.minutes, timer.round], [1, 25, 1]);
  const reread = advanceTimer(
    restored(timer, zero + 161 * min),
    zero + 161 * min,
  );
  assert.equal(reread.elapsed, null);
  assert.deepEqual(reread.timer, timer);
  assert.equal(
    actOnTimer(timer, { type: "dismiss" }, zero + 161 * min).completed,
    null,
  );
});

test("auto uses the scheduled boundaries, then stops after the fourth break", () => {
  const t = start(set(initialTimer(zero), { auto: true }));
  const after = (n) => advanceTimer(t, zero + n * min).timer;
  const second = after(38.5);
  assert.deepEqual(
    [second.phase, second.end, second.round],
    ["work", zero + 55 * min, 1],
  );
  assert.deepEqual(
    advanceTimer(restored(second, zero + 118 * min), zero + 118 * min).timer,
    after(118),
  );
  assert.equal(after(114).phase, "work");
  const last = after(115);
  assert.deepEqual(
    [last.phase, last.round, last.count, last.end],
    ["long", 4, 4, zero + 130 * min],
  );
  const finished = after(130);
  assert.deepEqual(
    [
      finished.phase,
      finished.round,
      finished.minutes,
      finished.completed,
      finished.status,
    ],
    ["work", 0, 100, "long", "idle"],
  );
  assert.deepEqual(after(470), finished);
});

test("skips, resets and manual switches do not count unfinished work", () => {
  const t = start();
  const skip = actOnTimer(t, { type: "skip" }, zero + 3 * min);
  assert.equal(skip.phase, "short");
  const back = actOnTimer(skip, { type: "skip" }, zero + 4 * min);
  assert.equal(back.phase, "work");
  const reset = actOnTimer(t, { type: "reset" }, zero + 24 * min);
  const other = actOnTimer(
    t,
    { type: "phase", phase: "long" },
    zero + 24 * min,
  );
  for (const result of [skip, back, reset, other]) {
    assert.equal(result.status, "idle");
    assert.equal(result.count + result.minutes + result.round, 0);
    assert.equal(result.remaining, defaults[result.phase] * min);
  }
  const onBoundary = actOnTimer(t, { type: "skip" }, t.end);
  assert.equal(onBoundary.phase, "short");
  assert.equal(onBoundary.count, 1);
});
test("duration settings reset only the active interval when its length changes", () => {
  const t = start();
  const opts = set(t, { bell: false, auto: true, short: 8 }, zero + 12 * min);
  assert.equal(opts.end, t.end);
  assert.equal(opts.status, "running");
  assert.equal(advanceTimer(opts, t.end).timer.end, t.end + 8 * min);
  const modified = set(opts, { work: 50 }, zero + 13 * min);
  assert.equal(modified.remaining, 50 * min);
  assert.equal(modified.status, "idle");
  assert.equal(modified.count, 0);
  for (const work of [-1, 0, NaN, 1.5, Infinity, 181, "12"]) {
    assert.equal(validMinutes(work), false);
    assert.equal(set(t, { work }), t);
  }
});

test("local calendar days attribute a session by its deadline, then reset daily totals", () => {
  const then = new Date(2026, 10, 19, 23, 23).getTime();
  const running = start(set(initialTimer(then), { auto: true }, then), then);
  const first = advanceTimer(running, then + 26 * min).timer;
  assert.equal(first.day, "2026-11-19");
  assert.equal(first.count, 1);
  const next = advanceTimer(running, then + 38 * min).timer;
  assert.deepEqual(
    [next.day, next.count, next.minutes, next.round],
    ["2026-11-20", 0, 0, 1],
  );
  const second = advanceTimer(first, then + 56 * min).timer;
  assert.deepEqual([second.count, second.minutes, second.round], [1, 25, 2]);
  assert.deepEqual(advanceTimer(running, then + 56 * min).timer, second);
});

test("damaged local data cannot set invalid durations, stale dates or endless cycles", () => {
  const t = readTimer(
    {
      status: "running",
      end: zero + 1000 * min,
      settings: { work: 900, short: 0, bell: "false", auto: 1 },
      count: -1,
      round: 12345,
      phase: "__proto__",
    },
    zero,
  );
  assert.deepEqual(advanceTimer(t, zero).timer, initialTimer(zero));
  assert.deepEqual(readTimer(null, zero), initialTimer(zero));
  assert.equal(
    readTimer({ phase: "short", status: "paused", remaining: -12 }, zero)
      .remaining,
    5 * min,
  );
  assert.equal(readScene("rain"), "rain");
  assert.equal(readScene("toString"), "studio");
});

const list = () =>
  ["a", "b", "c"].reduce(
    (board, id) =>
      editBoard(board, { type: "add", text: "  Việc " + id + " ", id }),
    readBoard(null),
  );
test("pinning a goal survives reordering and yields automatically when checked", () => {
  const board = list();
  const pinned = editBoard(board, { type: "pin", id: "b" });
  const moved = editBoard(pinned, { type: "move", id: "b", delta: 1 });
  assert.equal(goal(board).id, "a");
  assert.equal(goal(moved).id, "b");
  assert.equal(goal(readBoard(moved)).text, "Việc b");
  assert.deepEqual(
    moved.tasks.map((t) => t.id),
    ["a", "c", "b"],
  );
  const done = editBoard(moved, { type: "check", id: "b" });
  assert.equal(goal(done).id, "a");
  assert.equal(done.selected, "");
  assert.equal(editBoard(done, { type: "pin", id: "b" }), done);
  assert.equal(moved.tasks[2].done, false);
  assert.equal(editBoard(board, { type: "move", id: "a", delta: -1 }), board);
});
test("clearing and undoing completed work restores order and keeps intervening edits", () => {
  const board = list();
  const checked = editBoard(editBoard(board, { type: "check", id: "a" }), {
    type: "check",
    id: "c",
  });
  const cleared = editBoard(checked, { type: "clear" });
  assert.equal(cleared.tasks.length, 1);
  const changed = editBoard(cleared, {
    type: "rename",
    id: "b",
    text: "Gửi bản demo",
  });
  const removed = [0, 2].map((index) => ({
    index,
    task: checked.tasks[index],
  }));
  const restored = editBoard(changed, { type: "restore", removed });
  assert.deepEqual(
    restored.tasks.map((t) => t.text),
    ["Việc a", "Gửi bản demo", "Việc c"],
  );
  assert.equal(goal(restored).id, "b");
  const pinned = editBoard(restored, { type: "pin", id: "b" });
  const deleted = editBoard(pinned, { type: "delete", id: "b" });
  assert.equal(deleted.selected, "");
  assert.equal(goal(deleted), undefined);
  const markdown = boardText(restored, "Thử lần hai\n→ Gửi nhóm", "2026-12-31");
  assert.match(
    markdown,
    /- \[x\] Việc a\n- \[ \] Gửi bản demo\n- \[x\] Việc c/,
  );
  assert.ok(markdown.endsWith("Thử lần hai\n→ Gửi nhóm\n"));
});
test("the task board rejects malformed, blank, duplicate and excessive entries", () => {
  const valid = { id: "first", text: " x ", done: true };
  const tasks = [
    null,
    {},
    valid,
    { ...valid, text: "duplicate" },
    { id: "x", text: " " },
    { id: "*", text: "bad" },
    { id: "ok", text: "x".repeat(maxLabel + 5) },
  ];
  const b = readBoard({ tasks, selected: "first" });
  assert.equal(b.tasks.length, 2);
  assert.equal(b.tasks[1].text.length, maxLabel);
  assert.equal(b.selected, "");
  assert.equal(editBoard(b, { type: "add", id: "new", text: "  " }), b);
  assert.equal(editBoard(b, { type: "add", id: "first", text: "xx" }), b);
  const full = readBoard({
    tasks: Array.from({ length: maxTasks + 50 }, (_, i) => ({
      id: String(i),
      text: "ok",
    })),
  });
  assert.equal(full.tasks.length, maxTasks);
  assert.equal(
    editBoard(full, { type: "add", id: "more", text: "overflow" }),
    full,
  );
});
