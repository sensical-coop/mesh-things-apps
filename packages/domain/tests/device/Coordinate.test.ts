import { describe, expect, it } from "vitest";
import { parseCoordinate, roundCoordinate } from "../../src/device/Coordinate.ts";

describe("parseCoordinate", () => {
  it("keeps decimals whatever the separator", () => {
    expect(parseCoordinate("41.3851", 90)).toEqual({ ok: true, value: 41.3851 });
    expect(parseCoordinate(" 41,3851 ", 90)).toEqual({ ok: true, value: 41.3851 });
    expect(parseCoordinate("-2.17", 180)).toEqual({ ok: true, value: -2.17 });
    expect(parseCoordinate(".5", 90)).toEqual({ ok: true, value: 0.5 });
  });

  it("treats blank as no value", () => {
    expect(parseCoordinate("", 90)).toEqual({ ok: true, value: null });
    expect(parseCoordinate("   ", 180)).toEqual({ ok: true, value: null });
  });

  it("rejects garbage and out-of-range values", () => {
    expect(parseCoordinate("abc", 90)).toEqual({ ok: false });
    expect(parseCoordinate("1.234.567", 90)).toEqual({ ok: false });
    expect(parseCoordinate("1e3", 180)).toEqual({ ok: false });
    expect(parseCoordinate("90.0001", 90)).toEqual({ ok: false });
    expect(parseCoordinate("-181", 180)).toEqual({ ok: false });
    expect(parseCoordinate("180", 180)).toEqual({ ok: true, value: 180 });
  });

  it("rounds to six decimals", () => {
    expect(roundCoordinate(41.38512345)).toBe(41.385123);
    expect(roundCoordinate(-2.1700004)).toBe(-2.17);
  });
});
