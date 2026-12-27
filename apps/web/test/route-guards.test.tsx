import { expect, test } from "vitest";
import { mesh, serveConsole } from "./fixtures-data.ts";
import { operatorProfile, ownerProfile, staffProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";

const member = ownerProfile();

test.each([
  ["/console/archive", "member", member],
  ["/console/archive", "staff", staffProfile()],
  ["/console/sources", "member", member],
  ["/console/sinks", "member", member],
  ["/console/operator-requests", "member", member],
  ["/console/operator-requests", "staff", staffProfile()],
  ["/console/operator-requests", "operator", operatorProfile()],
  ["/console/plan-requests", "member", member],
  ["/console/plan-requests", "staff", staffProfile()],
  ["/console/plan-requests", "operator", operatorProfile()],
  ["/console/data-deletions", "member", member],
  ["/console/data-deletions", "staff", staffProfile()],
  ["/console/data-deletions", "operator", operatorProfile()],
])("%s sends a %s back to the meshes", async (path, _role, me) => {
  serveConsole({ me, meshes: [mesh()] });
  const { router } = renderApp(path);

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
});
