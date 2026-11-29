import assert from "node:assert/strict";
import { test } from "vitest";
import {
  lastDays,
  pollInterval,
  progressOf,
  requestOf,
  shiftDay,
} from "../src/features/export/model.ts";

test("shiftDay moves across months in UTC", () => {
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});

test("lastDays ends today and covers that many days", () => {
  const range = lastDays(7, new Date("2026-10-04T23:30:00Z"));
  assert.deepEqual(range, { start: "2026-09-28", stop: "2026-10-04" });
});

test("requestOf repeats a download, with its devices only when it had some", () => {
  assert.deepEqual(requestOf({ format: "csv", start: "2026-09-01", stop: "2026-09-02", node_ids: [7, 10] }), {
    format: "csv",
    start: "2026-09-01",
    stop: "2026-09-02",
    node_ids: [7, 10],
  });
  assert.deepEqual(requestOf({ format: "parquet", start: "2026-09-01", stop: "2026-09-01", node_ids: null }), {
    format: "parquet",
    start: "2026-09-01",
    stop: "2026-09-01",
  });
});

test("polling runs only while something is being prepared", () => {
  assert.equal(pollInterval([{ status: "ready" }, { status: "expired" }]), false);
  assert.equal(pollInterval([{ status: "ready" }, { status: "running" }]), 3000);
  assert.equal(pollInterval(undefined), false);
});

test("progressOf stays within 0 and 1", () => {
  assert.equal(progressOf({ days_done: 3, days_total: 4 }), 0.75);
  assert.equal(progressOf({ days_done: 0, days_total: 0 }), 0);
});
