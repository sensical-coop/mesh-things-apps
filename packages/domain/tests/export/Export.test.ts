import { describe, expect, it } from "vitest";
import { daysInRange, isActive, rangeProblem } from "../../src/export/Export.ts";
import { ExportStatus, RangeProblem } from "../../src/export/status.ts";

describe("export request", () => {
  it("counts both ends of the range", () => {
    expect(daysInRange("2026-01-01", "2026-01-01")).toBe(1);
    expect(daysInRange("2026-01-30", "2026-02-02")).toBe(4);
  });

  it("refuses what the API would", () => {
    expect(rangeProblem("", "2026-01-01")).toBe(RangeProblem.Missing);
    expect(rangeProblem("2026-01-02", "2026-01-01")).toBe(RangeProblem.Reversed);
    expect(rangeProblem("2025-01-01", "2026-01-01")).toBeNull();
    expect(rangeProblem("2024-12-31", "2026-01-01")).toBe(RangeProblem.TooLong);
    expect(rangeProblem("2026-01-01", "2026-01-31")).toBeNull();
  });

  it("is active while queued or running", () => {
    expect(isActive(ExportStatus.Queued)).toBe(true);
    expect(isActive(ExportStatus.Running)).toBe(true);
    expect(isActive(ExportStatus.Ready)).toBe(false);
  });
});
