import assert from "node:assert/strict";
import { test } from "vitest";
import { sessionState } from "../src/features/auth/queries.ts";

test("stale me data after a failed refetch is not a session", () => {
  assert.equal(sessionState({ isSuccess: true, isPending: false, data: { is_active: true } }), "active");
  assert.equal(sessionState({ isSuccess: false, isPending: false, data: { is_active: true } }), "guest");
  assert.equal(sessionState({ isSuccess: false, isPending: false }), "guest");
  assert.equal(sessionState({ isSuccess: false, isPending: true }), "loading");
});

test("an inactive owner (email not verified yet) is not a usable session", () => {
  assert.equal(sessionState({ isSuccess: true, isPending: false, data: { is_active: false } }), "unverified");
});
