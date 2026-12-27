import assert from "node:assert/strict";
import { test } from "vitest";
import { booleanFilter, matchesFilters } from "@/lib/list-filter";

const hill: Record<string, string> = { label: "Hill", status: "active" };
const get = (field: string) => hill[field];
const where = (field: string, operator: string, ...values: Array<string>) => ({ field, operator, values });

test("a row must pass every filter, and one its list doesn't know narrows nothing", () => {
  assert.equal(matchesFilters(get, []), true);
  assert.equal(matchesFilters(get, [where("label", "contains", "hi"), where("status", "is", "active")]), true);
  assert.equal(matchesFilters(get, [where("label", "contains", "hi"), where("status", "is_not", "active")]), false);
  assert.equal(matchesFilters(get, [where("status", "is_any_of", "renewSoon", "termsChanged")]), false);
  assert.equal(matchesFilters(get, [where("status", "is_none_of", "renewSoon", "termsChanged")]), true);
  assert.equal(matchesFilters(get, [where("label", "empty")]), false);
  assert.equal(matchesFilters(get, [where("unknown_field", "is", "x")]), true);
});

test("a yes/no filter reduces to the boolean the API takes, or to nothing", () => {
  assert.equal(booleanFilter(where("on", "is", "true")), true);
  assert.equal(booleanFilter(where("on", "is_not", "true")), false);
  assert.equal(booleanFilter(where("on", "is", "false")), false);
  assert.equal(booleanFilter(where("on", "is_any_of", "true", "false")), undefined);
});

test("a multi-valued field matches as a set", () => {
  const variants =
    (...values: Array<string>) =>
    () =>
      values;
  const having = (operator: string, ...values: Array<string>) =>
    matchesFilters(variants("env", "air"), [where("telemetry_variant", operator, ...values)]);
  assert.equal(having("has_any_of", "air", "power"), true);
  assert.equal(having("has_all_of", "env", "air"), true);
  assert.equal(having("has_all_of", "env", "power"), false);
  assert.equal(having("has_none_of", "env"), false);
  assert.equal(having("has_none_of", "power"), true);
  assert.equal(having("empty"), false);
  assert.equal(matchesFilters(variants(), [where("telemetry_variant", "empty")]), true);
});
