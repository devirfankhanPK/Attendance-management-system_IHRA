import assert from "node:assert/strict";
import { statusWithoutRecord as s, emptyDayNote, type EmptyDayInput } from "./roster.ts";

const base: EmptyDayInput = { dayType: "WORKING", onLeave: false, isFuture: false, isToday: false, shiftOver: false, dayHasRecords: true };
const t = (o: Partial<EmptyDayInput>) => s({ ...base, ...o });

assert.equal(t({ isToday: true, shiftOver: false }), "NOT_IN");
assert.equal(t({ isToday: true, shiftOver: true }), "ABSENT");
assert.equal(t({}), "ABSENT");
assert.equal(t({ dayHasRecords: false }), "NO_RECORD");
assert.equal(t({ isFuture: true }), "NO_RECORD");
assert.equal(t({ dayType: "WEEKEND" }), "WEEKEND");
assert.equal(t({ dayType: "HOLIDAY", onLeave: true }), "HOLIDAY");
assert.equal(t({ onLeave: true, isToday: true }), "ON_LEAVE");
assert.equal(t({ onLeave: true, isFuture: true }), "ON_LEAVE");
assert.equal(t({ dayType: "WEEKEND", isToday: true }), "WEEKEND");
assert.equal(emptyDayNote("NOT_IN"), "No punch yet today");
assert.equal(emptyDayNote("WEEKEND"), null);
console.log("roster: all checks passed");
