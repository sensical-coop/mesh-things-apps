import { describe, expect, it } from "vitest";
import { TermsStanding } from "../../src/terms/status.ts";
import { termsStanding } from "../../src/terms/Terms.ts";

const now = new Date("2026-09-26T00:00:00Z");
const base = {
  acceptedVersion: "platform-2026-09",
  expiresAt: null,
  pausedAt: null,
  currentVersion: "platform-2026-09",
  now,
};

describe("terms standing", () => {
  it("paused or past expiry is lapsed, whatever else", () => {
    expect(termsStanding({ ...base, pausedAt: "2026-09-20T00:00:00Z" })).toBe(TermsStanding.Lapsed);
    expect(termsStanding({ ...base, expiresAt: "2026-09-25T00:00:00Z" })).toBe(TermsStanding.Lapsed);
  });

  it("no acceptance, an older version, or close to lapsing", () => {
    expect(termsStanding({ ...base, acceptedVersion: null })).toBe(TermsStanding.None);
    expect(termsStanding({ ...base, currentVersion: "platform-2027-01" })).toBe(TermsStanding.Outdated);
    expect(termsStanding({ ...base, expiresAt: "2026-10-10T00:00:00Z" })).toBe(TermsStanding.Expiring);
    expect(termsStanding({ ...base, expiresAt: "2027-09-26T00:00:00Z" })).toBe(TermsStanding.Ok);
    expect(termsStanding(base)).toBe(TermsStanding.Ok);
  });
});
