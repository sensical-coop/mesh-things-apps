import assert from "node:assert/strict";
import { test } from "vitest";
import { lastDays, parseWindowMs, shiftDay } from "../src/lib/time.ts";

test("parseWindowMs reads number+unit windows", () => {
  assert.equal(parseWindowMs("1h"), 3_600_000);
  assert.equal(parseWindowMs("6h"), 21_600_000);
  assert.equal(parseWindowMs("1d"), 86_400_000);
  assert.equal(parseWindowMs("30m"), 1_800_000);
  assert.equal(parseWindowMs("bogus"), null);
});

test("shiftDay moves across months in UTC", () => {
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});

test("lastDays ends today and covers that many days", () => {
  const range = lastDays(7, new Date("2026-10-04T23:30:00Z"));
  assert.deepEqual(range, { start: "2026-09-28", stop: "2026-10-04" });
});
