import assert from "node:assert/strict";
import { test } from "vitest";
import { href, routes } from "../src/router/router.ts";

test("operator requests match the link in the backend's email", () => {
  assert.equal(href(routes.operatorRequest, { requestId: "abc" }), "/console/operator-requests/abc");
});
