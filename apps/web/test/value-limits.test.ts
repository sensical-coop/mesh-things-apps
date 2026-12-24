import { expect, test } from "vitest";
import { axisReach, limitsLabel } from "../src/components/series/value-limits.ts";
import { deviceListRefreshMs } from "../src/lib/refresh.ts";
import { readingStatus } from "../src/pages/devices/detail/device-detail.ts";

const NOW = Date.parse("2026-06-01T12:00:00Z");
const OPEN = { min: null, max: null };
const read = (value: unknown, time = "2026-06-01T11:59:00Z") => ({ value: value as number, time });

test("a reading is out of range only past a limit, and either limit may be missing", () => {
  const range = { min: 0, max: 40 };
  expect(readingStatus(read(41), range, 60, NOW)).toBe("outOfRange");
  expect(readingStatus(read(-1), range, 60, NOW)).toBe("outOfRange");
  expect(readingStatus(read(40), range, 60, NOW)).toBeNull();
  expect(readingStatus(read(0), range, 60, NOW)).toBeNull();
  expect(readingStatus(read(-300), { min: null, max: 40 }, 60, NOW)).toBeNull();
  expect(readingStatus(read(-300), OPEN, 60, NOW)).toBeNull();
  expect(readingStatus(read(null), range, 60, NOW)).toBeNull();
});

test("an old reading is stale before it is out of range, and never stale without an interval", () => {
  const old = read(99, "2026-06-01T11:00:00Z");
  expect(readingStatus(old, { min: 0, max: 40 }, 60, NOW)).toBe("stale");
  expect(readingStatus(old, OPEN, undefined, NOW)).toBeNull();
  expect(readingStatus(old, { min: 0, max: 40 }, undefined, NOW)).toBe("outOfRange");
  expect(readingStatus(undefined, OPEN, 60, NOW)).toBe("none");
});

test("the axis reaches a limit only when every value is past it", () => {
  expect(axisReach([50, 60], { min: 0, max: 40 })).toEqual({ min: 40 });
  expect(axisReach([-9, -5], { min: 0, max: 40 })).toEqual({ max: 0 });
  expect(axisReach([20, 60], { min: 0, max: 40 })).toEqual({});
  expect(axisReach([20, 21], { min: -40, max: 85 })).toEqual({});
  expect(axisReach([50], OPEN)).toEqual({});
  expect(axisReach([], { min: 0, max: 40 })).toEqual({});
});

test("a valid range reads with one open end, or not at all", () => {
  expect(limitsLabel({ min: 0, max: 40 }, String)).toBe("0 – 40");
  expect(limitsLabel({ min: 0, max: null }, String)).toBe("≥ 0");
  expect(limitsLabel({ min: null, max: 40 }, String)).toBe("≤ 40");
  expect(limitsLabel(OPEN, String)).toBeNull();
});

test("a long device list refreshes less often than a short one", () => {
  expect(deviceListRefreshMs(200)).toBe(60_000);
  expect(deviceListRefreshMs(201)).toBe(300_000);
});
