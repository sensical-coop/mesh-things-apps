import assert from "node:assert/strict";
import { test } from "vitest";
import { formatAxisTime, formatBytes, formatDays, formatRatio, formatSecondsAsHms } from "../src/lib/format.ts";

const labels = { yes: "Yes", no: "No", emDash: "—", hourUnit: "h", minuteUnit: "min", secondUnit: "s" };

test("formatSecondsAsHms splits a duration into hours, minutes, and seconds", () => {
  assert.equal(formatSecondsAsHms(null, labels), "—");
  assert.equal(formatSecondsAsHms(0, labels), "0 s");
  assert.equal(formatSecondsAsHms(45, labels), "45 s");
  assert.equal(formatSecondsAsHms(300, labels), "5 min");
  assert.equal(formatSecondsAsHms(3661, labels), "1 h 1 min 1 s");
});

test("an x-axis tick names the day once the chart spans more than one", () => {
  const iso = "2026-11-15T12:00:00Z";
  const hour = 3_600_000;
  assert.doesNotMatch(formatAxisTime(iso, 24 * hour, "en-US"), /Nov/);
  assert.match(formatAxisTime(iso, 25 * hour, "en-US"), /Nov 1[45].*\d:\d\d/);
  assert.match(formatAxisTime(iso, 90 * 24 * hour, "en-US"), /^Nov 1[45]$/);
  // Midnight on a chart of days is the day itself.
  assert.equal(formatAxisTime(new Date(2026, 10, 15).toISOString(), 30 * 24 * hour, "en-US"), "Nov 15");
});

// Intl joins with no-break and thin spaces; compare the words.
const plain = (text: string) => text.replaceAll(/\s/gu, " ");

test("formatBytes counts in thousands and writes the unit in the locale", () => {
  assert.equal(plain(formatBytes(1, "en")), "1 byte");
  assert.equal(plain(formatBytes(512, "en")), "512 bytes");
  assert.equal(plain(formatBytes(1536, "en")), "1.5 kB");
  assert.equal(plain(formatBytes(1536, "es")), "1,5 kB");
  assert.equal(plain(formatBytes(123_456, "en")), "123 kB");
  assert.equal(plain(formatBytes(999_950, "en")), "1 MB");
  assert.equal(plain(formatBytes(25_000_000, "en")), "25 MB");
});

test("formatRatio never rounds up to 100% or down to 0%", () => {
  assert.equal(formatRatio(null, "en", labels), "—");
  assert.equal(formatRatio(0, "en", labels), "0%");
  assert.equal(formatRatio(0.0004, "en", labels), "<1%");
  assert.equal(formatRatio(0.571, "en", labels), "57%");
  assert.equal(formatRatio(0.9996, "en", labels), "99%");
  assert.equal(formatRatio(1, "en", labels), "100%");
  assert.equal(plain(formatRatio(0.571, "es", labels)), "57 %");
});

test("formatDays collapses what the two days share", () => {
  assert.equal(plain(formatDays("2026-06-01", "2026-06-01", "en")), "Jun 1, 2026");
  assert.equal(plain(formatDays("2026-06-01", "2026-06-10", "en")), "Jun 1 – 10, 2026");
  assert.equal(plain(formatDays("2025-12-28", "2026-01-03", "en")), "Dec 28, 2025 – Jan 3, 2026");
});
