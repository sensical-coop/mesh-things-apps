import assert from "node:assert/strict";
import { test } from "vitest";
import {
  chartRangeQuery,
  customRangeFromDates,
  customRangeFromDays,
  customRangeSelection,
  defaultChartRange,
  windowForSpanMs,
  zoomInRange,
  zoomOutRange,
} from "../src/pages/devices/detail/chart-range.ts";

test("preset range omits stop in query", () => {
  const range = defaultChartRange();
  assert.deepEqual(chartRangeQuery(range), { start: "-24h" });
  assert.equal(range.spanMs, 86_400_000);
});

test("custom day range maps to ISO start/stop", () => {
  const start = new Date("2024-06-01T00:00:00.000Z");
  const end = new Date("2024-06-08T00:00:00.000Z");
  const mapped = customRangeFromDates(start, end);
  assert.equal(mapped.kind, "custom");
  assert.equal(mapped.start, start.toISOString());
  assert.equal(mapped.stop, end.toISOString());
  assert.equal(mapped.spanMs, end.getTime() - start.getTime());
  assert.equal(windowForSpanMs(mapped.spanMs), "6h");
});

test("windowForSpanMs picks a coarser bucket for longer spans", () => {
  assert.equal(windowForSpanMs(3_600_000), "1m");
  assert.equal(windowForSpanMs(6 * 3_600_000), "5m");
  assert.equal(windowForSpanMs(86_400_000), "1h");
  assert.equal(windowForSpanMs(7 * 86_400_000), "6h");
  assert.equal(windowForSpanMs(30 * 86_400_000), "1d");
});

test("picked days cover the whole of each day, the calendar reads them back, and today stops at now", () => {
  const now = new Date(2026, 5, 10, 15, 30);
  const oneDay = customRangeFromDays(new Date(2026, 5, 3), new Date(2026, 5, 3), now);
  assert.deepEqual(chartRangeQuery(oneDay), {
    start: new Date(2026, 5, 3).toISOString(),
    stop: new Date(2026, 5, 4).toISOString(),
  });
  assert.equal(customRangeSelection(oneDay)?.to.getDate(), 3);
  const untilToday = customRangeFromDays(new Date(2026, 5, 10), new Date(2026, 5, 8), now);
  assert.deepEqual(chartRangeQuery(untilToday), { start: new Date(2026, 5, 8).toISOString(), stop: now.toISOString() });
});

test("custom range swaps inverted dates", () => {
  const start = new Date("2024-06-08T00:00:00.000Z");
  const end = new Date("2024-06-01T00:00:00.000Z");
  const mapped = customRangeFromDates(start, end);
  assert.equal(mapped.kind, "custom");
  if (mapped.kind !== "custom") return;
  assert.equal(mapped.start, end.toISOString());
  assert.equal(mapped.stop, start.toISOString());
});

test("zooming in keeps the dragged span, but never below 15 minutes", () => {
  const wide = zoomInRange(new Date("2026-06-01T10:00:00Z"), new Date("2026-06-01T12:00:00Z"));
  assert.deepEqual(chartRangeQuery(wide), { start: "2026-06-01T10:00:00.000Z", stop: "2026-06-01T12:00:00.000Z" });
  const narrow = zoomInRange(new Date("2026-06-01T12:01:00Z"), new Date("2026-06-01T12:00:00Z"));
  assert.deepEqual(chartRangeQuery(narrow), { start: "2026-06-01T11:53:00.000Z", stop: "2026-06-01T12:08:00.000Z" });
});

test("zooming out doubles the span around its middle, never past now", () => {
  const now = new Date("2026-06-01T12:00:00Z");
  const past = customRangeFromDates(new Date("2026-06-01T08:00:00Z"), new Date("2026-06-01T09:00:00Z"));
  assert.deepEqual(chartRangeQuery(zoomOutRange(past, now)), {
    start: "2026-06-01T07:30:00.000Z",
    stop: "2026-06-01T09:30:00.000Z",
  });
  const last24h = zoomOutRange(defaultChartRange(), now);
  assert.deepEqual(chartRangeQuery(last24h), { start: "2026-05-30T12:00:00.000Z", stop: "2026-06-01T12:00:00.000Z" });
});
