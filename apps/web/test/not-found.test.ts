import assert from "node:assert/strict";
import { isNotFound } from "@tanstack/react-router";
import { test } from "vitest";
import { isNotFoundError, requireUuid } from "../src/lib/not-found.ts";

const id = "3f2b8c1e-7a4d-4c2e-9b1a-0d6e5f4a3b2c";

test("requireUuid lets a uuid through and throws the router's notFound for anything else", () => {
  assert.doesNotThrow(() => requireUuid(id));
  for (const bad of ["hill", `${id}x`, ""]) {
    assert.throws(
      () => requireUuid(bad),
      (error) => isNotFound(error),
    );
  }
});

test("isNotFoundError reads the status attached to a failed request", () => {
  assert.equal(isNotFoundError({ detail: "No Mesh matches the given query.", status: 404 }), true);
  assert.equal(isNotFoundError({ detail: "Forbidden", status: 403 }), false);
  assert.equal(isNotFoundError(null), false);
});
