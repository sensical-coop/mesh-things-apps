import { formatUnit } from "@mtt/domain/measurement/unit";
import { expect, test } from "vitest";

test("formatUnit spells catalog units for reading", () => {
  expect(formatUnit("degC")).toBe("°C");
  expect(formatUnit("ug/m3")).toBe("µg/m³");
  expect(formatUnit("W/m2")).toBe("W/m²");
  expect(formatUnit("1/degC")).toBe("1/°C");
  expect(formatUnit("hPa")).toBe("hPa");
  expect(formatUnit("m/s")).toBe("m/s");
  expect(formatUnit(null)).toBe("");
});
