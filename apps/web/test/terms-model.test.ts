import assert from "node:assert/strict";
import { test } from "vitest";
import { allStatementsAccepted, termsLocale } from "../src/features/terms/model.ts";

test("every statement the API sent must be accepted, not just some", () => {
  const ids = ["controller", "authority", "sensitive"];
  assert.equal(allStatementsAccepted(ids, new Set()), false);
  assert.equal(allStatementsAccepted(ids, new Set(["controller", "authority"])), false);
  assert.equal(allStatementsAccepted(ids, new Set(ids)), true);
  assert.equal(allStatementsAccepted([], new Set(["controller"])), false);
});

test("terms come in English unless the console is in Spanish", () => {
  assert.equal(termsLocale("es"), "es");
  assert.equal(termsLocale("es-ES"), "es");
  assert.equal(termsLocale("en-GB"), "en");
  assert.equal(termsLocale("ca"), "en");
});

test("termsEnforcedFrom: only a 404 turns terms off; anything unknown counts as on", async () => {
  const { termsEnforcedFrom } = await import("../src/features/terms/model.ts");
  assert.equal(termsEnforcedFrom({ loaded: true, errorStatus: undefined }), true);
  assert.equal(termsEnforcedFrom({ loaded: false, errorStatus: 404 }), false);
  // Still loading, a server error, or no connection: unknown, and callers keep asking for terms.
  assert.equal(termsEnforcedFrom({ loaded: false, errorStatus: undefined }), undefined);
  assert.equal(termsEnforcedFrom({ loaded: false, errorStatus: 500 }), undefined);
  assert.equal(termsEnforcedFrom({ loaded: false, errorStatus: 401 }), undefined);
});
