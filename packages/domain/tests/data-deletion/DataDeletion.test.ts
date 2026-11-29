import { describe, expect, it } from "vitest";
import { isOverdue } from "../../src/data-deletion/DataDeletion.ts";
import { DataDeletionStatus } from "../../src/data-deletion/status.ts";

describe("data deletion", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");

  it("is overdue when pending past its date", () => {
    const pending = { status: DataDeletionStatus.Pending, deleteAfter: "2026-01-01T00:00:00Z" };
    expect(isOverdue(pending, now)).toBe(true);
    expect(isOverdue(pending, now - 1)).toBe(false);
    expect(isOverdue({ ...pending, status: DataDeletionStatus.Done }, now)).toBe(false);
  });
});
