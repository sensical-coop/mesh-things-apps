import { describe, expect, it } from "vitest";
import { discoveryNeedsOperator, isWellKnownPsk } from "../../src/mesh/psk.ts";

describe("psk", () => {
  it("treats blank and one-byte keys as well known", () => {
    expect(isWellKnownPsk("AQ==")).toBe(true);
    expect(isWellKnownPsk("")).toBe(true);
    expect(isWellKnownPsk(null)).toBe(true);
    expect(isWellKnownPsk("c2VjcmV0")).toBe(false);
    expect(isWellKnownPsk("not base64!")).toBe(false);
  });

  it("asks for an operator only when discovery would run on a well-known key", () => {
    expect(discoveryNeedsOperator(false, "AQ==", undefined)).toBe(false);
    expect(discoveryNeedsOperator(true, "AQ==", "c2VjcmV0")).toBe(true);
    expect(discoveryNeedsOperator(true, "", "AQ==")).toBe(true);
    expect(discoveryNeedsOperator(true, "", undefined)).toBe(false);
    expect(discoveryNeedsOperator(true, "c2VjcmV0", "AQ==")).toBe(false);
  });
});
