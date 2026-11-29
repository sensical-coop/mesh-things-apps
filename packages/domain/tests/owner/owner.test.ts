import { describe, expect, it } from "vitest";
import { secondsUntilResendAllowed } from "../../src/owner/verification.ts";

describe("resend cooldown", () => {
  it("none before any email has been sent", () => {
    expect(secondsUntilResendAllowed(null, Date.now())).toBe(0);
  });

  it("counts down from the cooldown window and clamps at zero", () => {
    const sentAt = "2026-01-01T00:00:00.000Z";
    const at = Date.parse(sentAt);
    expect(secondsUntilResendAllowed(sentAt, at + 10_000)).toBe(50);
    expect(secondsUntilResendAllowed(sentAt, at + 60_000)).toBe(0);
    expect(secondsUntilResendAllowed(sentAt, at + 90_000)).toBe(0);
  });
});
