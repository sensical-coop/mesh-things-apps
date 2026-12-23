import assert from "node:assert/strict";
import { test } from "vitest";
import { availableResolutions, zoomResolution } from "../src/pages/devices/detail/chart-resolution.ts";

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
