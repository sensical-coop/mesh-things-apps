import assert from "node:assert/strict";
import { test } from "vitest";
import { href, routes } from "../src/router/router.ts";

test("href fills $params of a route", () => {
  assert.equal(href(routes.device, { deviceUuid: "abc" }), "/console/devices/abc");
});

test("operator requests match the link in the backend's email", () => {
  assert.equal(href(routes.operatorRequest, { requestId: "abc" }), "/console/operator-requests/abc");
});
