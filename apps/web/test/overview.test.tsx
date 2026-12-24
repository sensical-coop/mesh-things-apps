import type { DeviceRead } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import { device, mesh, MESH_ID, OTHER_MESH_ID, serveShell, STRANGER_ID } from "./fixtures-data.ts";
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

test("the console opens on the caller's own meshes, the one with a gateway down first", async () => {
  const asked = serve(
    [
      own({ label: "Fine" }),
      own({ id: OTHER_MESH_ID, label: "Broken" }),
      mesh({ id: "10000000-0000-4000-8000-000000000003", label: "Theirs", owner_id: STRANGER_ID, is_public: true }),
    ],
    {
      [MESH_ID]: [live(1), live(2, { is_allowed: false, last_seen: null })],
      [OTHER_MESH_ID]: [live(3), downGateway],
    },
  );
  renderApp("/console");

  expect(await screen.findByRole("heading", { name: "Gateways down" })).toBeTruthy();
  const titles = main()
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
  expect(titles).toEqual(["Broken", "Fine"]);
  expect(screen.getByText("1 of your meshes needs attention.")).toBeTruthy();
  // The blocked device counts on neither side.
  expect(screen.getAllByText(/of \d+ live/).map((count) => count.textContent)).toEqual(["1 of 2 live", "1 of 1 live"]);
  expect(asked).not.toContain("10000000-0000-4000-8000-000000000003");
});

test("a mesh that fails to load says so and leaves the others on the page", async () => {
  serve([own({ label: "Fine" }), own({ id: OTHER_MESH_ID, label: "Lost" })], { [MESH_ID]: [live(1)] });
  renderApp("/console");

  expect(await screen.findByText(/This mesh's devices didn't load/)).toBeTruthy();
  expect(screen.getByText("1 of 1 live")).toBeTruthy();
});

test("a caller with no mesh of their own is sent to the list", async () => {
  serve([]);
  renderApp("/console");

  expect(await screen.findByText(/You have no meshes yet/)).toBeTruthy();
  expect(main().getByRole("link", { name: "Go to meshes" }).getAttribute("href")).toBe("/console/meshes");
});

test("devices go silent as time passes, though the API sends the same list again", async () => {
  serve([own()], { [MESH_ID]: [live(1, { name: "Hill gateway", is_gateway: true })] });
  const { client } = renderApp("/console");
  expect(await screen.findByText("1 of 1 live")).toBeTruthy();

  vi.setSystemTime(new Date("2026-06-01T13:00:00Z"));
  await client.refetchQueries();

  expect(await screen.findByText("0 of 1 live")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Gateways down" })).toBeTruthy();
});

test("Show in table opens the mesh with its devices filtered", async () => {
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
    .click(await screen.findByRole("button", { name: "Show in table" }));

  await waitFor(() => expect(router.state.location.pathname).toBe(`/console/meshes/${MESH_ID}`));
  const table = await screen.findByRole("table");
  expect(await within(table).findByText("Hill gateway")).toBeTruthy();
  await waitFor(() => expect(within(table).queryByText("Node 1")).toBeNull());
});

test("only the page itself is current in the navigation, never the home it sits under", async () => {
  serve([own()], { [MESH_ID]: [] });
  server.use(
    http.get(`${API}/devices`, () => HttpResponse.json([])),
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
