import { describe, expect, it } from "vitest";
import type { AlgorithmSpec } from "../../src/algorithm/Algorithm.ts";
import type { BlueprintStep } from "../../src/blueprint/Blueprint.ts";
import { versionProblems } from "../../src/blueprint/validateVersion.ts";

const EC: AlgorithmSpec = {
  name: "ec_sensor_ppb",
  inputs: ["working", "temperature"],
  outputs: ["ppb"],
  params: [
    { name: "sensitivity", calibration: true, required: true },
    { name: "coefficient", calibration: false, required: false },
  ],
  mode: "pointwise",
};
const PPB: AlgorithmSpec = {
  name: "ppb_to_ugm3",
  inputs: ["ppb"],
  outputs: ["ugm3"],
  params: [{ name: "weight", calibration: false, required: true }],
  mode: "pointwise",
};
const CATALOG = [EC, PPB];

const first: BlueprintStep = {
  key: "ppb",
  order: 0,
  functionName: "ec_sensor_ppb",
  inputs: { working: "slot:working", temperature: "slot:temperature" },
  params: {},
  outputs: { ppb: "no2_ppb" },
};
const second: BlueprintStep = {
  key: "ugm3",
  order: 1,
  functionName: "ppb_to_ugm3",
  inputs: { ppb: "step:ppb.ppb" },
  params: { weight: 46 },
  outputs: { ugm3: "no2_ugm3" },
};
const slots = [{ slot: "working" }, { slot: "temperature" }];

describe("versionProblems", () => {
  it("accepts steps that read slots and earlier steps, whatever the array order", () => {
    expect(versionProblems(slots, [second, first], CATALOG)).toEqual([]);
  });

  it("refuses a version without steps", () => {
    expect(versionProblems([], [], CATALOG)).toEqual([{ kind: "noSteps" }]);
  });

  it("refuses a step that reads a later step, or leaves an input unset", () => {
    const early = { ...second, order: 0 };
    const late = { ...first, order: 1 };
    expect(versionProblems(slots, [early, late], CATALOG)).toEqual([{ kind: "inputUnset", key: "ugm3", input: "ppb" }]);
    expect(versionProblems(slots, [{ ...first, inputs: { working: "slot:working" } }], CATALOG)).toEqual([
      { kind: "inputUnset", key: "ppb", input: "temperature" },
      { kind: "slotUnused", slot: "temperature" },
    ]);
  });

  it("reports names, repeats, missing params and outputs once each", () => {
    const problems = versionProblems(
      [{ slot: "Bad" }, { slot: "working" }, { slot: "working" }, { slot: "spare" }],
      [
        { ...first, key: "Key", inputs: { working: "slot:working", temperature: "slot:working" } },
        { ...second, key: "Key", params: {}, outputs: { ugm3: "no2_ppb" }, inputs: { ppb: "slot:working" } },
        { ...second, key: "other", order: 2, outputs: {}, inputs: { ppb: "slot:working" } },
      ],
      CATALOG,
    );
    expect(problems).toEqual([
      { kind: "slotName", slot: "Bad" },
      { kind: "slotTwice", slot: "working" },
      { kind: "stepKey", key: "Key" },
      { kind: "stepKey", key: "Key" },
      { kind: "paramRequired", key: "Key", param: "weight" },
      { kind: "fieldTwice", field: "no2_ppb" },
      { kind: "noOutput", key: "other" },
      { kind: "slotUnused", slot: "spare" },
    ]);
  });

  it("names an unknown algorithm and only lets pointwise ones run", () => {
    expect(versionProblems(slots, [{ ...first, functionName: "nope" }], CATALOG)).toContainEqual({
      kind: "unknownAlgorithm",
      key: "ppb",
      name: "nope",
    });
    expect(versionProblems(slots, [first], [{ ...EC, mode: "windowed" }])).toEqual([
      { kind: "notPointwise", key: "ppb", name: "ec_sensor_ppb" },
    ]);
  });
});
