import assert from "node:assert/strict";
import { test } from "vitest";
import { booleanFilter, matchesFilter } from "@/lib/list-filter";

const where = (field: string, operator: string, ...values: Array<string>) => ({ field, operator, values });

test("a single value is compared without regard to case", () => {
  assert.equal(matchesFilter("Hill", where("label", "contains", "hi")), true);
  assert.equal(matchesFilter("Hill", where("label", "empty")), false);
  assert.equal(matchesFilter("active", where("status", "is_not", "active")), false);
  assert.equal(matchesFilter("active", where("status", "is_any_of", "renewSoon", "termsChanged")), false);
  assert.equal(matchesFilter("active", where("status", "is_none_of", "renewSoon", "termsChanged")), true);
});

test("a yes/no filter reduces to the boolean the API takes, or to nothing", () => {
  assert.equal(booleanFilter(where("on", "is", "true")), true);
  assert.equal(booleanFilter(where("on", "is_not", "true")), false);
  assert.equal(booleanFilter(where("on", "is", "false")), false);
  assert.equal(booleanFilter(where("on", "is_any_of", "true", "false")), undefined);
});

test("a multi-valued field matches as a set", () => {
  const having = (operator: string, ...values: Array<string>) =>
    matchesFilter(["env", "air"], where("telemetry_variant", operator, ...values));
  assert.equal(having("has_any_of", "air", "power"), true);
  assert.equal(having("has_all_of", "env", "air"), true);
  assert.equal(having("has_all_of", "env", "power"), false);
  assert.equal(having("has_none_of", "env"), false);
  assert.equal(having("has_none_of", "power"), true);
  assert.equal(having("empty"), false);
  assert.equal(matchesFilter([], where("telemetry_variant", "empty")), true);
});
