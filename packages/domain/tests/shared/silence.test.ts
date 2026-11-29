import { describe, expect, it } from "vitest";
import { isSilent } from "../../src/shared/silence";

const t0 = Date.parse("2026-01-01T00:00:00.000Z");

describe("isSilent", () => {
  it("never seen is silent", () => {
    expect(isSilent(null, 300, t0)).toBe(true);
  });

  it("within five intervals is live", () => {
    expect(isSilent("2026-01-01T00:00:00.000Z", 300, t0 + 1_500_000)).toBe(false);
  });

  it("a missing or zero interval means 300 s", () => {
    expect(isSilent("2026-01-01T00:00:00.000Z", 0, t0 + 1_400_000)).toBe(false);
    expect(isSilent("2026-01-01T00:00:00.000Z", undefined, t0 + 1_501_000)).toBe(true);
  });

  it("past five intervals is silent", () => {
    expect(isSilent("2026-01-01T00:00:00.000Z", 300, t0 + 1_501_000)).toBe(true);
  });
});
