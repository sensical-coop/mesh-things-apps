import assert from "node:assert/strict";
import { test } from "vitest";
import { deviceListParams } from "@/features/device/list-params";

const first = { sorting: [], pageIndex: 0 };
const params = (field: string, operator: string, ...values: Array<string>) => {
  const { limit: _limit, offset: _offset, ...rest } = deviceListParams([{ field, operator, values }], first);
  return rest;
};

test("each filter of the devices list becomes the API's parameter", () => {
  assert.deepEqual(params("label", "contains", "roof | hill"), { search: "roof | hill" });
  assert.deepEqual(params("mesh_id", "is", "a"), { mesh_id__in: ["a"] });
  assert.deepEqual(params("mesh_id", "is_any_of", "a", "b"), { mesh_id__in: ["a", "b"] });
  assert.deepEqual(params("mesh_id", "is_not", "a"), { mesh_id__not_in: ["a"] });
  assert.deepEqual(params("mesh_id", "is_none_of", "a", "b"), { mesh_id__not_in: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant", "has_any_of", "a", "b"), { telemetry_variant: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant", "has_all_of", "a", "b"), { telemetry_variant__all: ["a", "b"] });
  assert.deepEqual(params("telemetry_variant", "has_none_of", "a"), { telemetry_variant__none: ["a"] });
  assert.deepEqual(params("is_allowed", "is", "true"), { is_allowed: true });
  assert.deepEqual(params("archive_enabled", "is_not", "true"), { archive_enabled: false });
});

test("the sort and the page become ordering, limit and offset", () => {
  assert.deepEqual(deviceListParams([], { sorting: [{ id: "device", desc: true }], pageIndex: 2 }), {
    limit: 25,
    offset: 50,
    ordering: ["-name"],
  });
});
