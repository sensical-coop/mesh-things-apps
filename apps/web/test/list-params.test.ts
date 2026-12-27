import assert from "node:assert/strict";
import { test } from "vitest";
import { deviceListParams } from "../src/features/device/list-params.ts";

const first = { sorting: [], pageIndex: 0 };
const params = (queryString: string) => {
  const { limit: _limit, offset: _offset, ...rest } = deviceListParams(queryString, first);
  return rest;
};

test("each filter of the devices list becomes the API's parameter", () => {
  assert.deepEqual(params(""), {});
  assert.deepEqual(params("label=contains%3Aroof%20%7C%20hill"), { search: "roof | hill" });
  assert.deepEqual(params("mesh_id=is:a"), { mesh_id__in: ["a"] });
  assert.deepEqual(params("mesh_id=is_any_of:a|b"), { mesh_id__in: ["a", "b"] });
  assert.deepEqual(params("mesh_id=is_not:a"), { mesh_id__not_in: ["a"] });
  assert.deepEqual(params("mesh_id=is_not_any_of:a|b"), { mesh_id__not_in: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant=has_any_of:a|b"), { telemetry_variant: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant=has_all_of:a|b"), { telemetry_variant__all: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant=has_none_of:a"), { telemetry_variant__none: ["a"] });
  assert.deepEqual(params("is_allowed=is:true&archive_enabled=is_not:true&has_postprocessing=is:false"), {
    is_allowed: true,
    archive_enabled: false,
    has_postprocessing: false,
  });
});

test("the sort and the page become ordering, limit and offset", () => {
  assert.deepEqual(deviceListParams("", { sorting: [{ id: "device", desc: true }], pageIndex: 2 }), {
    limit: 25,
    offset: 50,
    ordering: ["-name"],
  });
});
