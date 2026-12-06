import { describe, expect, it } from "vitest";
import { formatNodeId, parseNodeId } from "../../src/device/NodeId.ts";

describe("node id", () => {
  it("reads decimal and hex, with or without the !", () => {
    expect(parseNodeId("2130636288", "decimal")).toBe(2_130_636_288);
    expect(parseNodeId("!7efeee00", "hex")).toBe(2_130_636_288);
    expect(parseNodeId("7EFEEE00", "hex")).toBe(2_130_636_288);
    expect(parseNodeId("0x7efeee00", "hex")).toBe(2_130_636_288);
    expect(parseNodeId(" !ffffffff ", "hex")).toBe(4_294_967_295);
  });

  it("rejects empty, malformed, and out-of-range ids", () => {
    for (const [raw, format] of [
      ["", "decimal"],
      ["!", "hex"],
      ["!7efeee0g", "hex"],
      ["!100000000", "hex"],
      ["4294967296", "decimal"],
      ["12.5", "decimal"],
      ["-1", "decimal"],
    ] as const) {
      expect(parseNodeId(raw, format)).toBeNull();
    }
  });

  it("writes Meshtastic's !hex form", () => {
    expect(formatNodeId(2_130_636_288, "hex")).toBe("!7efeee00");
    expect(formatNodeId(255, "hex")).toBe("!000000ff");
    expect(formatNodeId(255, "decimal")).toBe("255");
  });
});
