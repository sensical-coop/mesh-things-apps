import type { DataDeletion } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MESH_ID, OTHER_MESH_ID, mesh, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

function deletion(overrides: Partial<DataDeletion> = {}): DataDeletion {
  return {
    id: "50000000-0000-4000-8000-000000000001",
    mesh_id: MESH_ID,
    source_id: null,
    reason: "mesh_deleted",
    requested_by_id: null,
    requested_at: "2026-06-01T00:00:00Z",
    delete_after: "2026-06-20T00:00:00Z",
    data_until: null,
    status: "pending",
    attempts: 0,
    last_error: "",
    completed_at: null,
    ...overrides,
  };
}

/** A superuser's session and an API holding `rows`, which filters them by `?status=`. */
function serve(rows: Array<DataDeletion>) {
  const asked: Array<string | null> = [];
  serveShell([mesh()]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile({ is_superuser: true, is_staff: true }))),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/sources`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, ({ request }) => {
      const status = new URL(request.url).searchParams.get("status");
      asked.push(status);
      return HttpResponse.json(rows.filter((row) => !status || status === "all" || row.status === status));
    }),
  );
  return asked;
}

const rowOf = (text: string) => screen.getByText(text).closest("tr") as HTMLElement;

test("a pending deletion past its date is marked overdue; a future one is scheduled", async () => {
  serve([
    deletion({ id: "50000000-0000-4000-8000-000000000003", status: "cancelled", last_error: "Not pending" }),
    deletion({
      id: "50000000-0000-4000-8000-000000000001",
      delete_after: "2026-06-10T00:00:00Z",
      attempts: 2,
      last_error: "S3 timeout",
    }),
    deletion({
      id: "50000000-0000-4000-8000-000000000002",
      mesh_id: OTHER_MESH_ID,
      delete_after: "2026-06-20T00:00:00Z",
    }),
  ]);
  renderApp("/console/data-deletions");

  expect(await screen.findByText("Overdue")).toBeTruthy();
  expect(screen.getAllByText("Scheduled").length).toBeGreaterThan(0);
  expect(screen.getByText(/2 failed attempts: S3 timeout/)).toBeTruthy();
  expect(screen.queryByText(/Not pending/)).toBeNull();
});

test("a deletion that is done is never overdue, however old its date", async () => {
  serve([deletion({ status: "done", delete_after: "2026-01-01T00:00:00Z", completed_at: "2026-01-02T00:00:00Z" })]);
  renderApp("/console/data-deletions");

  await userEvent.setup().click(await screen.findByRole("tab", { name: "Deleted" }));

  const row = (await screen.findByText("Garden")).closest("tr") as HTMLElement;
  expect(within(row).getByText("Deleted")).toBeTruthy();
  expect(screen.queryByText("Overdue")).toBeNull();
});

test("names the mesh while it exists and says 'Deleted mesh' once it is gone", async () => {
  serve([
    deletion({ id: "50000000-0000-4000-8000-000000000001", mesh_id: MESH_ID }),
    deletion({ id: "50000000-0000-4000-8000-000000000002", mesh_id: OTHER_MESH_ID }),
  ]);
  renderApp("/console/data-deletions");

  expect(await screen.findByText("Garden")).toBeTruthy();
  expect(within(rowOf("Deleted mesh")).getByText(OTHER_MESH_ID.slice(0, 8))).toBeTruthy();
});

test("the status filter asks the API for that status, and says so when nothing matches", async () => {
  const asked = serve([]);
  renderApp("/console/data-deletions");
  expect(await screen.findByText("Nothing scheduled.")).toBeTruthy();

  await userEvent.setup().click(screen.getByRole("tab", { name: "Cancelled" }));

  expect(await screen.findByText("No deletions here.")).toBeTruthy();
  expect(asked).toContain("cancelled");
});

test.each([
  ["staff", ownerProfile({ is_staff: true })],
  ["operator", ownerProfile({ role: "operator" })],
  ["member", ownerProfile()],
])("a %s cannot open the schedule and lands on the meshes", async (_role, me) => {
  serveShell([mesh()]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/sources`, () => HttpResponse.json([])),
  );
  const { router } = renderApp("/console/data-deletions");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
});
