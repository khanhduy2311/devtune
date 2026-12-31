import test from "node:test";
import {
  growGarden,
  readGarden,
  growth,
  allSessions,
} from "../src/desk/garden.ts";
import {
  exportJournal,
  addDoneTasks,
  recordedDays,
} from "../src/desk/logbook.ts";
import assert from "node:assert/strict";
import {
  initialTimer,
  readTimer,
  advanceTimer,
  actOnTimer,
  clockSeconds,
  clockMinutes,
  flowBreak,
  countingUp,
  defaults,
} from "../src/desk/timer.ts";
import {
  durationText,
  focusStats,
  creditDay,
  readProgress,
  statsCSV,
  isDay,
} from "../src/desk/progress.ts";
import { readMix, ambientCommand, hasSound, silent } from "../src/desk/mix.ts";
import {
  readPresets,
  getCompanion,
  applyCompanion,
  templateByName,
  getStyle,
} from "../src/desk/presets.ts";
import { readPet, changeLook, lookOf } from "../src/pet.ts";

const min = 60000;
const now = new Date(2026, 11, 30, 23, 30).getTime();
const act = (timer, type, at = now) => actOnTimer(timer, { type }, at);
const flow = () => act(initialTimer(now), "flow");
test("Flowtime preserves milliseconds across pauses and reload, and credits once", () => {
  const fresh = flow();
  assert.equal(countingUp(fresh), true);
  assert.equal(clockSeconds(fresh, now), 0);
  const running = act(fresh, "start");
  assert.equal(act(running, "finish", now + 999), running);
  const paused = act(running, "pause", now + 15 * min + 890);
  const restored = readTimer(paused, now + 60 * min);
  assert.equal(clockSeconds(restored, now + 60 * min), 900);
  const resumed = act(restored, "start", now + 61 * min);
  const woken = readTimer(resumed, now + 71 * min + 300);
  assert.equal(clockSeconds(woken, now + 71 * min + 300), 1501);
  const completed = act(woken, "finish", now + 71 * min + 300);
  assert.equal(completed.phase, "short");
  assert.equal(clockMinutes(completed), 5);
  assert.equal(completed.status, "idle");
  assert.equal(completed.minutes, 25);
  assert.deepEqual(completed.progress, {
    "2026-12-31": { count: 1, flows: 1, seconds: 1501, flowSeconds: 1501 },
  });
  assert.equal(act(completed, "finish", now + 72 * min), completed);
  const rest = act(completed, "start", now + 75 * min);
  const done = advanceTimer(
    readTimer(rest, now + 85 * min),
    now + 85 * min,
  ).timer;
  assert.equal(countingUp(done), true);
  assert.equal(done.status, "idle");
  assert.equal(done.count, 1);
  assert.equal(clockSeconds(done, now + 85 * min), 0);
});
test("Flowtime excludes abandoned work and deliberately starts no further sessions on auto", () => {
  const started = act(
    { ...flow(), settings: { ...defaults, auto: true } },
    "start",
  );
  const paused = act(started, "pause", now + 12 * min);
  for (const type of ["skip", "reset"]) {
    const reset = act(paused, type, now + 13 * min);
    assert.equal(reset.count, 0);
    assert.equal(clockSeconds(reset, now + 14 * min), 0);
  }
  const finished = act(paused, "finish", now + 14 * min);
  assert.equal(finished.status, "idle");
  assert.equal(finished.minutes, 12);
  assert.equal(flowBreak(1), 1);
  assert.equal(flowBreak(45 * 60), 9);
  assert.equal(flowBreak(8 * 3600), 30);
});
test("legacy activity survives midnight, automatic Pomodoros count only work periods", () => {
  const old = {
    ...initialTimer(now),
    minutes: 25,
    count: 1,
    progress: undefined,
    settings: { ...defaults, auto: true },
  };
  const start = act(readTimer(old, now), "start");
  const completed = advanceTimer(start, now + 140 * min).timer;
  assert.equal(completed.progress["2026-12-30"].seconds, 50 * 60);
  assert.equal(completed.progress["2026-12-31"].count, 3);
  assert.equal(completed.count, 3);
  assert.deepEqual(
    readTimer(completed, now + 140 * min).progress,
    completed.progress,
  );
  const cleared = readTimer(
    act(completed, "clearHistory", now + 140 * min),
    now + 140 * min,
  );
  assert.deepEqual(cleared.progress, {});
  assert.equal(cleared.gardenOffset, 5);
  assert.equal(cleared.count, 0);
});
test("Focus Analytics groups by local calendar days and includes yesterday in an unbroken streak", () => {
  let data = {};
  for (const d of [1, 2, 3, 21, 29, 30])
    data = creditDay(
      data,
      "2026-12-" + String(d).padStart(2, "0"),
      600,
      d === 30,
    );
  const week = focusStats(data, 7, "2026-12-31");
  assert.equal(week.streak, 2);
  assert.equal(week.longest, 3);
  assert.equal(week.total.seconds, 1200);
  assert.equal(week.total.flowSeconds, 600);
  assert.equal(week.activeDays, 2);
  assert.equal(week.series.length, 7);
  assert.equal(focusStats(data, 30, "2027-01-01").streak, 0);
  assert.equal(focusStats(data, 30, "2026-12-31").total.count, 5);
  assert.equal(focusStats(data, 365, "2026-12-31").total.count, 6);
  assert.equal(durationText(3800), "1 giờ 3 phút");
  assert.equal(durationText(33), "33 giây");
  assert.equal(statsCSV(data).split("\r\n").length, 7);
  assert.equal(isDay("2026-02-29"), false);
  assert.deepEqual(
    readProgress({
      ...data,
      "2026-02-30": data["2026-12-01"],
      "2026-01-01": { count: 99 },
      bad: null,
    }),
    data,
  );
});
test("ambient levels are bounded, unknown sources ignored and commands require valid arguments", () => {
  assert.deepEqual(
    readMix({ fire: 666, master: -9, cafe: 72.3, rain: "abc", src: "foreign" }),
    { ...silent, master: 0, cafe: 72, fire: 100 },
  );
  assert.equal(hasSound(silent), false);
  assert.deepEqual(ambientCommand("RAIN 60"), {
    type: "level",
    key: "rain",
    level: 60,
  });
  assert.equal(ambientCommand("rain 101"), null);
  assert.equal(ambientCommand("rain -1"), null);
  assert.equal(ambientCommand("rain 45 later"), null);
  assert.equal(ambientCommand("").type, "open");
});
test("workspace presets allow only safe style values, never replace progress or another pet's outfit", () => {
  const current = changeLook(readPet({ seconds: 402 }), { name: "Mochi 2" });
  const old = changeLook(readPet({ species: "fox", seconds: 98 }), {
    name: "Fox",
  });
  const stored = {
    name: "  Bàn  làm việc ",
    view: "likes",
    pet: getCompanion(old),
    style: { theme: 99, accent: "bad", glass: 999 },
    settings: { work: 0 },
    mix: { fire: 38 },
    note: "hidden",
  };
  const presets = readPresets([
    stored,
    stored,
    { ...stored, name: "coding" },
    null,
  ]);
  assert.equal(presets.length, 1);
  assert.equal(presets[0].name, "Bàn làm việc");
  assert.equal(presets[0].style.theme, 0);
  assert.equal(presets[0].style.glass, 70);
  assert.equal(presets[0].style.accent, "");
  assert.equal(presets[0].settings.work, 25);
  assert.equal("note" in presets[0], false);
  const changed = applyCompanion(current, presets[0].pet);
  assert.equal(lookOf(changed).name, "Fox");
  assert.equal(lookOf(changed, "cat").name, "Mochi 2");
  assert.equal(changed.seconds, 402);
  assert.equal(changed.universe, current.universe);
  assert.equal(templateByName("deep coding").mode, "coding");
  assert.equal(getStyle({ theme: 6 }).theme, 6);
});

test("all garden plots grow together, harvesting only resets the chosen one", () => {
  const a = readGarden(null);
  assert.equal(a.plots.length, 5);
  assert.equal(growth(a.plots[0], 0), 0);
  assert.equal(growGarden(a, 1, 2, { type: "harvest" }), a);
  const b = growGarden(a, 1, 2, { type: "seed", seed: "star" });
  const c = growGarden(b, 1, 2, { type: "pot", pot: "rose" });
  assert.equal(growth(c.plots[1], 2), 2);
  const d = growGarden(c, 1, 3, { type: "harvest" });
  assert.equal(d.harvest.star, 1);
  assert.equal(d.plots[1].pot, "rose");
  assert.equal(growth(d.plots[1], 3), 0);
  assert.equal(growth(d.plots[2], 3), 3);
  assert.equal(growGarden(d, 1, 3, { type: "harvest" }), d);
  assert.deepEqual(readGarden(JSON.parse(JSON.stringify(d))), d);
  assert.deepEqual(
    readGarden({
      plots: [{ seed: "lost", pot: "constructor", since: -1 }],
      sky: "lost",
      harvest: { star: -9 },
    }),
    a,
  );
  assert.equal(
    allSessions({ "2026-12-29": { count: 3 }, "2026-12-31": { count: 2 } }),
    5,
  );
});
test("daily journal appends completed work once, ignores empty dates and exports newest first", () => {
  const tasks = [
    { text: "pending", done: false },
    { text: "done", done: true },
  ];
  const entry = addDoneTasks("A note", tasks);
  assert.equal(entry, "A note\n\n- [x] done");
  assert.equal(addDoneTasks(entry, tasks), entry);
  const entries = {
    "2026-12-29": entry,
    "2026-12-30": "  ",
    "2026-12-31": "Newest",
    bad: "skip",
  };
  assert.deepEqual(recordedDays(entries), ["2026-12-31", "2026-12-29"]);
  const text = exportJournal(entries, creditDay({}, "2026-12-31", 1500, false));
  assert.match(text, /1 phiên · 25 phút/);
  assert.ok(text.indexOf("Newest") < text.indexOf("A note"));
  assert.doesNotMatch(text, /pending|skip|12-30/);
});
