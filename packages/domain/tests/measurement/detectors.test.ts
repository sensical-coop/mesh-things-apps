import { describe, expect, it } from "vitest";
import { validRangeIsPair } from "../../src/measurement/detectors.ts";

describe("detectors", () => {
  it("sets or clears the valid range together", () => {
    expect(validRangeIsPair(null, null)).toBe(true);
    expect(validRangeIsPair(0, 10)).toBe(true);
    expect(validRangeIsPair(0, null)).toBe(false);
    expect(validRangeIsPair(null, 10)).toBe(false);
  });
});
