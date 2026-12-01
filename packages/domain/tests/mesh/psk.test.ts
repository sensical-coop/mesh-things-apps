import { describe, expect, it } from "vitest";
import { discoveryNeedsOperator } from "../../src/mesh/psk.ts";

describe("psk", () => {
  it("treats a typed one-byte key as well known, and a real or unreadable one as private", () => {
    expect(discoveryNeedsOperator(true, "AQ==", undefined)).toBe(true);
    expect(discoveryNeedsOperator(true, "c2VjcmV0", undefined)).toBe(false);
    expect(discoveryNeedsOperator(true, "not base64!", undefined)).toBe(false);
  });

  it("asks for an operator only when discovery would run on a well-known key", () => {
    expect(discoveryNeedsOperator(false, "AQ==", undefined)).toBe(false);
    expect(discoveryNeedsOperator(true, "AQ==", "c2VjcmV0")).toBe(true);
    expect(discoveryNeedsOperator(true, "", "AQ==")).toBe(true);
    expect(discoveryNeedsOperator(true, "", null)).toBe(true);
    expect(discoveryNeedsOperator(true, "", undefined)).toBe(false);
    expect(discoveryNeedsOperator(true, "c2VjcmV0", "AQ==")).toBe(false);
  });
});
