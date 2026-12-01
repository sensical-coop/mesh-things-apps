import assert from "node:assert/strict";
import { test } from "vitest";
import { formatAxisTime, formatBytes, formatSecondsAsHms } from "../src/lib/format.ts";

test("formatSecondsAsHms splits a duration into hours, minutes, and seconds", () => {
  assert.equal(formatSecondsAsHms(null), "—");
  assert.equal(formatSecondsAsHms(0), "0 s");
  assert.equal(formatSecondsAsHms(45), "45 s");
  assert.equal(formatSecondsAsHms(300), "5 min");
  assert.equal(formatSecondsAsHms(3661), "1 h 1 min 1 s");
});

test("an x-axis tick names the day once the chart spans more than one", () => {
  const iso = "2026-11-15T12:00:00Z";
  const hour = 3_600_000;
  assert.doesNotMatch(formatAxisTime(iso, 24 * hour, "en-US"), /Nov/);
  assert.match(formatAxisTime(iso, 25 * hour, "en-US"), /Nov 1[45].*\d:\d\d/);
  assert.match(formatAxisTime(iso, 90 * 24 * hour, "en-US"), /^Nov 1[45]$/);
});

test("formatBytes picks a unit", () => {
  assert.equal(formatBytes(512, "en"), "512 B");
  assert.equal(formatBytes(1536, "en"), "1.5 KB");
  assert.equal(formatBytes(25 * 1024 * 1024, "en"), "25 MB");
});
