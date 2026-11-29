import { describe, expect, it } from "vitest";
import { parseRef } from "../../src/blueprint/refs.ts";

describe("parseRef", () => {
  it("reads slot and step references", () => {
    expect(parseRef("slot:working")).toEqual({ kind: "slot", slot: "working" });
    expect(parseRef("step:ppb.concentration_ppb")).toEqual({ kind: "step", key: "ppb", output: "concentration_ppb" });
    expect(parseRef("ads1115.channel_0")).toBeNull();
  });
});
