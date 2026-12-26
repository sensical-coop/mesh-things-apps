import type { DataDeletion, DeviceRead } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import {
  device,
  devicesPage,
  exportRow,
  mesh,
  MESH_ID,
  OTHER_MESH_ID,
  serveShell,
  STRANGER_ID,
} from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const NOW = "2026-06-01T12:00:00Z";
const own = (overrides = {}) => mesh({ owner_id: ME.id, ...overrides });

/** Devices of each mesh by its id; a mesh left out answers 503. */
function serve(meshes: Array<ReturnType<typeof mesh>>, fleets: Record<string, Array<DeviceRead>> = {}) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(NOW));
  serveShell(meshes);
  const asked: Array<string> = [];
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ME)),
    http.get(`${API}/readings/exports`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/:id/devices`, ({ params }) => {
      asked.push(String(params.id));
      const fleet = fleets[String(params.id)];
      return fleet ? HttpResponse.json(fleet) : HttpResponse.json({ detail: "Unavailable" }, { status: 503 });
    }),
  );
  return asked;
}

afterEach(() => vi.useRealTimers());

const live = (n: number, overrides: Partial<DeviceRead> = {}) =>
  device({
    uuid: `20000000-0000-4000-8000-00000000000${n}`,
    node_id: n,
    name: `Node ${n}`,
    last_seen: NOW,
    ...overrides,
  });
const downGateway = live(9, { name: "Hill gateway", is_gateway: true, last_seen: "2026-05-30T12:00:00Z" });
const main = () => within(screen.getByRole("main"));

/** The rows of one of the two tables, each as its cells' text. */
async function rowsOf(title: string) {
  const heading = await screen.findByRole("heading", { level: 2, name: title });
  const table = await within(heading.closest<HTMLElement>("section, [data-slot=frame]") ?? document.body).findByRole(
    "grid",
  );
  await waitFor(() => expect(table.querySelector("tbody td a, tbody td[colspan]")).toBeTruthy());
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent));
}
const problems = async () => (await rowsOf("Needs attention")).map(([problem, where]) => `${problem}: ${where}`);

test("lists what is wrong across the caller's own meshes, a mesh with nothing live before a gateway down", async () => {
  const deadId = "10000000-0000-4000-8000-000000000004";
  const asked = serve(
    [
      own({ label: "Fine" }),
      own({ id: OTHER_MESH_ID, label: "Broken" }),
      own({ id: deadId, label: "Dead" }),
      mesh({ id: "10000000-0000-4000-8000-000000000003", label: "Theirs", owner_id: STRANGER_ID, is_public: true }),
    ],
    {
      [MESH_ID]: [live(1), live(2, { is_allowed: false, last_seen: null })],
      [OTHER_MESH_ID]: [live(3), downGateway],
      [deadId]: [live(4, { last_seen: "2026-06-01T09:00:00Z" })],
    },
  );
  renderApp("/console");

  expect(await rowsOf("Needs attention")).toEqual([
    ["No device live", "Dead", "3 hours ago", "Node 4"],
    ["Gateways down", "Broken", "2 days ago", "Hill gateway"],
    ["Blocked", "Fine", "", "Node 2"],
  ]);
  // The blocked device counts on neither side.
  expect(await rowsOf("Your meshes")).toEqual([
    ["Broken", "1 of 2 live"],
    ["Dead", "0 of 1 live"],
    ["Fine", "1 of 1 live"],
  ]);
  expect(asked).not.toContain("10000000-0000-4000-8000-000000000003");
});

test("a mesh that fails to load says so and leaves the others on the page", async () => {
  serve([own({ label: "Fine" }), own({ id: OTHER_MESH_ID, label: "Lost" })], { [MESH_ID]: [live(1)] });
  renderApp("/console");

  expect(await problems()).toEqual(["Its devices didn't load: Lost"]);
  expect(screen.getByText("1 of 1 live")).toBeTruthy();
});

test("an operator sees their own sources that are down, and only a superuser's page asks for deletions", async () => {
  serve([own()], { [MESH_ID]: [live(1)] });
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile({ role: "operator" }))),
    http.get(`${API}/sources`, () =>
      HttpResponse.json([
        source({ id: "50000000-0000-4000-8000-000000000001", label: "Cut", status: "disconnected" }),
        source({
          id: "50000000-0000-4000-8000-000000000002",
          label: "Lapsed",
          status: "paused",
          paused_at: "2026-05-30T12:00:00Z",
        }),
        source({ id: "50000000-0000-4000-8000-000000000003", label: "Up" }),
        source({ id: "50000000-0000-4000-8000-000000000004", status: "disconnected", created_by_id: STRANGER_ID }),
      ]),
    ),
  );
  renderApp("/console");

  // No handler for /data-deletions: asking for it would fail the test.
  expect(await problems()).toEqual(["Source paused: Lapsed", "Source disconnected: Cut"]);
});

const deletion = (overrides: Partial<DataDeletion>): DataDeletion => ({
  id: "60000000-0000-4000-8000-000000000001",
  mesh_id: MESH_ID,
  source_id: null,
  reason: "mesh_deleted",
  requested_by_id: null,
  requested_at: "2026-05-01T12:00:00Z",
  delete_after: "2026-06-02T12:00:00Z",
  data_until: null,
  status: "pending",
  attempts: 0,
  last_error: "",
  completed_at: null,
  ...overrides,
});

test("a superuser sees the deletions due within two days and any that is overdue", async () => {
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] });
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile({ is_superuser: true }))),
    http.get(`${API}/sources`, () => HttpResponse.json([])),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () =>
      HttpResponse.json([
        deletion({ id: "60000000-0000-4000-8000-000000000002", delete_after: "2026-06-03T10:00:00Z" }),
        deletion({ mesh_id: OTHER_MESH_ID }),
        deletion({ id: "60000000-0000-4000-8000-000000000003", delete_after: "2026-06-04T12:00:00Z" }),
        deletion({ id: "60000000-0000-4000-8000-000000000004", delete_after: "2026-05-20T12:00:00Z" }),
      ]),
    ),
  );
  renderApp("/console");

  expect(await problems()).toEqual([
    "Deletion overdue: Garden",
    `Readings deleted soon: ${OTHER_MESH_ID}`,
    "Readings deleted soon: Garden",
  ]);
});

test("a failed download is listed until it is asked for again or a week goes by", async () => {
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] });
  const failed = { status: "failed" as const, finished_at: null };
  server.use(
    http.get(`${API}/readings/exports`, () =>
      HttpResponse.json([
        exportRow({ id: "30000000-0000-4000-8000-000000000001", created_at: "2026-05-31T12:00:00Z", ...failed }),
        exportRow({
          id: "30000000-0000-4000-8000-000000000002",
          format: "parquet",
          created_at: "2026-05-31T11:00:00Z",
          ...failed,
        }),
        exportRow({
          id: "30000000-0000-4000-8000-000000000003",
          format: "parquet",
          created_at: "2026-05-31T12:00:00Z",
        }),
        exportRow({
          id: "30000000-0000-4000-8000-000000000004",
          mesh_id: OTHER_MESH_ID,
          created_at: "2026-05-01T12:00:00Z",
          ...failed,
        }),
      ]),
    ),
  );
  renderApp("/console");

  expect(await rowsOf("Needs attention")).toEqual([["Download failed", "Garden", "yesterday", ""]]);
});

test("a request that failed can be repeated without losing the rows the others gave", async () => {
  let down = true;
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1), downGateway] });
  server.use(
    http.get(`${API}/readings/exports`, () =>
      down ? HttpResponse.json({ detail: "Unavailable" }, { status: 503 }) : HttpResponse.json([]),
    ),
  );
  renderApp("/console");
  expect(await screen.findByText("Your downloads didn't load.")).toBeTruthy();
  expect(await problems()).toEqual(["Gateways down: Garden"]);

  down = false;
  await userEvent
    .setup({ advanceTimers: vi.advanceTimersByTime })
    .click(screen.getByRole("button", { name: "Try again" }));

  await waitFor(() => expect(screen.queryByText("Your downloads didn't load.")).toBeNull());
  expect(await problems()).toEqual(["Gateways down: Garden"]);
});

test("a caller with no mesh of their own is sent to the list", async () => {
  serve([]);
  renderApp("/console");

  expect(await screen.findByRole("heading", { level: 2, name: "You have no meshes yet" })).toBeTruthy();
  expect(main().getByRole("link", { name: "Go to meshes" }).getAttribute("href")).toBe("/console/meshes");
});

test("devices go silent as time passes, though the API sends the same list again", async () => {
  serve([own()], { [MESH_ID]: [live(1, { name: "Hill gateway", is_gateway: true })] });
  const { client } = renderApp("/console");
  expect(await screen.findByText("1 of 1 live")).toBeTruthy();

  vi.setSystemTime(new Date("2026-06-01T13:00:00Z"));
  await client.refetchQueries();

  expect(await screen.findByText("0 of 1 live")).toBeTruthy();
  expect(await problems()).toEqual(["No device live: Garden"]);
});

test("a problem opens the mesh the mesh with its devices filtered", async () => {
  serve([own()], { [MESH_ID]: [live(1), downGateway] });
  server.use(
    http.get(`${API}/protocols`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/${MESH_ID}`, () => HttpResponse.json(own())),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/readings/meshes/${MESH_ID}/stats`, () => HttpResponse.json({}, { status: 503 })),
  );
  const { router } = renderApp("/console");
  await userEvent
    .setup({ advanceTimers: vi.advanceTimersByTime })
    .click(await screen.findByRole("link", { name: "Gateways down" }));

  await waitFor(() => expect(router.state.location.pathname).toBe(`/console/meshes/${MESH_ID}`));
  await screen.findByRole("heading", { level: 2, name: "Devices" });
  const table = await within(document.getElementById("mesh-devices")!).findByRole("grid");
  expect(await within(table).findByText("Hill gateway")).toBeTruthy();
  await waitFor(() => expect(within(table).queryByText("Node 1")).toBeNull());
});

test("only the page itself is current in the navigation, never the home it sits under", async () => {
  serve([own()], { [MESH_ID]: [] });
  server.use(
    http.get(`${API}/devices`, ({ request }) => devicesPage([], request)),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
  );
  renderApp("/console/devices");

  const nav = await screen.findByRole("navigation", { name: "Primary" });
  expect(within(nav).getByRole("link", { name: "Devices" }).getAttribute("aria-current")).toBe("page");
  expect(within(nav).getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
  const trail = screen.getByRole("navigation", { name: "breadcrumb" });
  expect(within(trail).getByText("Devices")).toBeTruthy();
  expect(within(trail).queryByText("Home")).toBeNull();
});
