import assert from "node:assert/strict";
import { listQueryBoolean, matchesListQuery } from "@mtt/contracts/list-filter";
import { test } from "vitest";

const hill: Record<string, string> = { label: "Hill", status: "active", source: "default", devices: "true" };
const get = (field: string) => hill[field];

test("a bare value or an unknown operator matches as is, and an empty scalar doesn't narrow", () => {
  assert.equal(matchesListQuery(get, "source=default"), true);
  assert.equal(matchesListQuery(get, "source=custom"), false);
  assert.equal(
    matchesListQuery((field) => (field === "label" ? "nope:x" : undefined), "label=nope:x"),
    true,
  );
  assert.equal(matchesListQuery(get, "label=contains:"), true);
  assert.equal(matchesListQuery(get, "label=empty:"), false);
});

test("the wire is read URL-encoded, with `|` between set values", () => {
  assert.equal(matchesListQuery(get, "label=contains%3Ahi&status=is_any_of%3Aactive%7CrenewSoon"), true);
  assert.equal(matchesListQuery(get, "label=contains%3Ahi&status=is_any_of%3ArenewSoon%7CtermsChanged"), false);
});

test("matchesListQuery needs every filter to pass", () => {
  assert.equal(matchesListQuery(get, ""), true);
  assert.equal(matchesListQuery(get, "label=contains:hi&status=is:active"), true);
  assert.equal(matchesListQuery(get, "label=contains:hi&status=is_not:active"), false);
  assert.equal(matchesListQuery(get, "status=is_any_of:renewSoon|termsChanged"), false);
  assert.equal(matchesListQuery(get, "unknown_field=is:x"), true);
});

test("listQueryBoolean reduces a filter to the bare boolean the API takes", () => {
  assert.equal(listQueryBoolean("has_postprocessing=is%3Atrue", "has_postprocessing"), true);
  assert.equal(listQueryBoolean("has_postprocessing=is_not%3Atrue", "has_postprocessing"), false);
  assert.equal(listQueryBoolean("has_postprocessing=false", "has_postprocessing"), false);
  assert.equal(listQueryBoolean("has_postprocessing=is_any_of%3Atrue%7Cfalse", "has_postprocessing"), undefined);
  assert.equal(listQueryBoolean("label=contains%3Ax", "has_postprocessing"), undefined);
});

test("matchesListQuery matches a multi-valued field as a set", () => {
  const variants: Record<string, Array<string>> = { telemetry_variant: ["env", "air"] };
  const getList = (field: string) => variants[field];
  assert.equal(matchesListQuery(getList, "telemetry_variant=has_any_of:air|power"), true);
  assert.equal(matchesListQuery(getList, "telemetry_variant=has_all_of:env|air"), true);
  assert.equal(matchesListQuery(getList, "telemetry_variant=has_all_of:env|power"), false);
  assert.equal(matchesListQuery(getList, "telemetry_variant=has_none_of:env"), false);
  assert.equal(matchesListQuery(getList, "telemetry_variant=has_none_of:power"), true);
  assert.equal(matchesListQuery(getList, "telemetry_variant=empty:"), false);
  assert.equal(
    matchesListQuery(() => [], "telemetry_variant=empty:"),
    true,
  );
});
