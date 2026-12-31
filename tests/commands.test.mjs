import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readCommand,
  parseFocus,
  durationSeconds,
  findTrack,
} from "../src/commands.ts";
const songs = [
  { id: "a", title: "An Thần", author: "Thắng" },
  { id: "b", title: "Vết Mưa", author: "Vũ Cát Tường" },
];
test("Command parsing keeps Vietnamese, handles keyboard prefixes and prevents accidental commands", () => {
  assert.deepEqual(readCommand("> PlAy Vết Mưa"), {
    known: true,
    name: "play",
    arg: "Vết Mưa",
    explicit: true,
  });
  assert.equal(readCommand("test").known, false);
  assert.equal(readCommand("playground").known, false);
  for (const name of ["analytics", "smart", "universe"]) {
    assert.deepEqual(readCommand("> " + name), {
      known: true,
      name,
      arg: "",
      explicit: true,
    });
  }
  assert.equal(findTrack(songs, "an than").id, "a");
  assert.equal(findTrack(songs, "'vu cat tuong'").id, "b");
  assert.equal(findTrack(songs, ""), undefined);
});
test("Time and optional Focus arguments are bounded and interpreted literally", () => {
  assert.equal(durationSeconds("25m"), 1500);
  assert.equal(durationSeconds("10s"), 10);
  assert.equal(durationSeconds("3h"), 10800);
  assert.equal(durationSeconds("1+1"), 0);
  assert.deepEqual(parseFocus('25m --max 2 --end "vet mua"', songs), {
    minutes: 25,
    twice: true,
    last: "b",
  });
  assert.deepEqual(parseFocus("1h --no-repeat", songs), {
    minutes: 60,
    twice: false,
    last: "",
  });
  for (const arg of ["99h", "0m", "10m --end unknown", "25m --max 9", "-1m"])
    assert.equal(typeof parseFocus(arg, songs), "string");
});
