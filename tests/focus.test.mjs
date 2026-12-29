import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { focusProgress, planFocus, replanFocus } from "../src/focus.ts";
const items = JSON.parse(
  readFileSync(new URL("../src/test-playlist.json", import.meta.url)),
).tracks;
const tracks = Object.fromEntries(items.map((t) => [t.id, t]));
const last = items.at(-1).id;

test("25 min with Vết Mưa finishes exactly without changing per-song defaults", () => {
  const p = planFocus(items, 1500, true, last);
  assert.equal(p.total, 1500);
  assert.equal(p.ids.at(-1), last);
  assert.equal(p.plays[items[1].id], 2);
  assert.equal(p.ids.length, 5);
  assert.equal(items[1].plays, 1);
  assert.equal(planFocus(items, 1500, false, last).total, 1498);
});
test("Every preset, cap and closing song reaches the longest whole-song duration", () => {
  for (const min of [15, 25, 45, 50])
    for (const allow of [true, false])
      for (const end of ["", ...Object.keys(tracks)]) {
        const target = min * 60;
        const best = planFocus(items, target, allow, end);
        const totals = new Set([end ? tracks[end].duration : 0]);
        for (const t of items)
          if (t.id !== end) {
            for (const prev of Array.from(totals)) {
              if (prev + t.duration <= target) totals.add(prev + t.duration);
              if (allow && prev + 2 * t.duration <= target)
                totals.add(prev + 2 * t.duration);
            }
          }
        assert.equal(best.total, Math.max(...totals));
        assert.equal(
          best.ids.reduce(
            (sum, id) => sum + tracks[id].duration * best.plays[id],
            0,
          ),
          best.total,
        );
        if (end) {
          assert.equal(best.ids.at(-1), end);
          assert.equal(best.plays[end], 1);
        }
        assert.equal(new Set(best.ids).size, best.ids.length);
        assert(
          Object.values(best.plays).every(
            (n) => n >= 1 && n <= (allow ? 2 : 1),
          ),
        );
      }
});
test("Skip respects heard rounds, excludes spent tracks and replans around the closer", () => {
  const plan = planFocus(items, 1500, true, last);
  const session = {
    plan,
    options: { last, twice: true, minutes: 25 },
    pool: items.map((t) => t.id),
    spent: 0,
  };
  const now = items[1].id;
  assert.equal(focusProgress(session, tracks, now, 2, 13), 406);
  const next = replanFocus(session, tracks, now, 2, 13);
  assert.equal(next.spent, 406);
  assert(!next.pool.includes(items[0].id) && !next.pool.includes(now));
  assert(next.plan.total <= 1094);
  assert.equal(next.plan.ids.at(-1), last);
});
test("Ignore live and pending, reject an impossible closer and handle short sessions", () => {
  const p = planFocus(
    [
      { id: "live", timing: "live", duration: 790 },
      { id: "none", duration: 0 },
      ...items,
    ],
    100,
    true,
  );
  assert.equal(p.skipped, 2);
  assert.equal(p.total, 0);
  assert.equal(planFocus(items, 200, true, last).invalidEnd, true);
  assert.equal(planFocus(items, 1000, true, "missing").invalidEnd, true);
  assert.deepEqual(planFocus(items, 252, true, last).ids, [last]);
});
