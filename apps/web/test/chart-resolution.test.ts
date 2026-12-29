import assert from "node:assert/strict";
import { test } from "vitest";
import { availableResolutions, windowForSpanMs, zoomResolution } from "../src/pages/devices/detail/chart-resolution.ts";

test("a 24h span offers fine-grained resolutions but not 1 day", () => {
  const values = new Set(availableResolutions(86_400_000).map((option) => option.value));
  assert.ok(values.has("5m"));
  assert.ok(values.has("1h"));
  assert.ok(!values.has("1d"));
});

test("a 30 day span excludes resolutions that would yield too many points", () => {
  const values = new Set(availableResolutions(30 * 86_400_000).map((option) => option.value));
  assert.ok(!values.has("1m"));
  assert.ok(!values.has("5m"));
  assert.ok(values.has("1d"));
});

test("a zoom picks the finest resolution that stays readable", () => {
  assert.equal(zoomResolution(15 * 60_000), "1m");
  assert.equal(zoomResolution(86_400_000), "5m");
  assert.equal(zoomResolution(30 * 86_400_000), "3h");
});

test("the resolution a span starts on is always one it offers", () => {
  for (const hours of [1, 2, 6, 7, 24, 48, 49, 24 * 7, 24 * 14, 24 * 15, 24 * 30]) {
    const spanMs = hours * 3_600_000;
    const offered = availableResolutions(spanMs).map((option) => option.value);
    assert.ok(offered.includes(windowForSpanMs(spanMs)), `${hours}h starts on ${windowForSpanMs(spanMs)}`);
  }
});
