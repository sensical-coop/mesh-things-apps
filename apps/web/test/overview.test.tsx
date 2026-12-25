import type { DataDeletion, DeviceRead } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import {
  device,
  exportRow,
  mesh,
  MESH_ID,
  meshStats,
  OTHER_MESH_ID,
  serveShell,
  STRANGER_ID,
} from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const DEAD_ID = "10000000-0000-4000-8000-000000000004";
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
    http.get(`${API}/readings/meshes/:id/stats`, ({ params }) => HttpResponse.json(meshStats(String(params.id)))),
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

/** Each mesh's row as its name, how many are live, and its rows. */
async function rows() {
  const list = await screen.findByRole("region", { name: "Your meshes" });
  return within(list)
    .getAllByRole("article")
    .map((row) => {
      const problems = within(row).queryAllByRole("listitem");
      return [
        within(row).getByRole("heading", { level: 2 }).textContent,
        within(row).queryByText(/^of \d+ live$/)?.textContent ?? null,
        ...(problems.length
          ? problems.map(spaced)
          : [within(row).queryByText(/^(All working|No devices)/)?.textContent]),
      ];
    });
}
/** A row's pieces, which only the layout sets apart. */
const spaced = (row: HTMLElement) =>
  [...row.querySelectorAll("span")]
    .filter((piece) => !piece.querySelector("span"))
    .map((piece) => piece.textContent)
    .join(" | ");
/** The notices about anything but a mesh's devices. */
async function alerts() {
  const list = await screen.findByRole("region", { name: "Needs attention" });
  return [...list.querySelectorAll("[data-slot=alert]")].map(
    (alert) =>
      `${within(alert as HTMLElement).getByRole("heading").textContent}: ${alert.querySelector("p")!.textContent}`,
  );
}
const verdict = async (name: string) => expect(await screen.findByRole("heading", { level: 1, name })).toBeTruthy();
/** A figure of all the meshes, with what it says under it. */
const figure = (label: string) => screen.getByText(label).closest("div.gap-1")?.textContent;

test("lists what is wrong across the caller's own meshes, the healthy ones last", async () => {
  const asked = serve(
    [
      own({ label: "Fine" }),
      own({ id: OTHER_MESH_ID, label: "Broken" }),
      own({ id: DEAD_ID, label: "Dead" }),
      mesh({ id: "10000000-0000-4000-8000-000000000003", label: "Theirs", owner_id: STRANGER_ID, is_public: true }),
    ],
    {
      [MESH_ID]: [live(1), live(2, { is_allowed: false, last_seen: null })],
      [OTHER_MESH_ID]: [live(3), downGateway],
      [DEAD_ID]: [live(4, { last_seen: "2026-06-01T09:00:00Z" })],
    },
  );
  renderApp("/console");

  // The blocked device counts on neither side, and is no reason to worry.
  expect(await rows()).toEqual([
    ["Broken", "1 of 2 live", "Gateways down | Hill gateway | 2 days ago"],
    ["Dead", "0 of 1 live", "No device live | 3 hours ago"],
    ["Fine", "1 of 1 live", "Blocked | Node 2"],
  ]);
  await verdict("2 of your 3 meshes need attention");
  expect(screen.getByText("1 mesh with no device live and 1 gateway down")).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Needs attention" })).toBeNull();
  expect(asked).not.toContain("10000000-0000-4000-8000-000000000003");
});

test("a mesh with much wrong names the worst devices and sums up the rest", async () => {
  const quiet = (n: number) => live(n, { last_seen: "2026-06-01T09:00:00Z" });
  serve([own({ label: "Garden" })], {
    [MESH_ID]: [
      live(1),
      quiet(2),
      quiet(3),
      quiet(4),
      downGateway,
      live(5, { protocol_mismatch: true }),
      live(6, { is_allowed: false }),
    ],
  });
  server.use(
    http.get(`${API}/readings/meshes/:id/stats`, ({ params }) => {
      const stats = meshStats(String(params.id));
      const gateways = [{ time: "2026-01-01T05:00:00+00:00", value: 2 }];
      return HttpResponse.json({
        ...stats,
        summary: { ...stats.summary, packets: 5 },
        activity: { nodes: [], gateways },
      });
    }),
  );
  renderApp("/console");

  expect(await rows()).toEqual([
    [
      "Garden",
      "2 of 6 live",
      "Gateways down | Hill gateway | 2 days ago",
      "Went quiet today | Node 2, Node 3, and 1 more | 3 hours ago",
      "2 more problems",
    ],
  ]);
  expect(await screen.findByText("22 of the last 24 hours without signal")).toBeTruthy();
});

test("a mesh that fails to load says so and leaves the others on the page", async () => {
  serve([own({ label: "Fine" }), own({ id: OTHER_MESH_ID, label: "Lost" })], { [MESH_ID]: [live(1)] });
  renderApp("/console");

  expect(await rows()).toEqual([
    ["Lost", null, "Its devices didn't load"],
    ["Fine", "1 of 1 live", "All working"],
  ]);
  await verdict("1 of your 2 meshes needs attention");
  expect(figure("Live devices")).toContain("of 1 device · 1 mesh didn't load");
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
  expect(await alerts()).toEqual(["Source paused: Lapsed · 2 days ago", "Source disconnected: Cut"]);
  await verdict("Your mesh is working well");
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

  expect(await alerts()).toEqual([
    "Deletion overdue: Garden · 12 days ago",
    `Readings deleted soon: ${OTHER_MESH_ID} · in 23 hours`,
    "Readings deleted soon: Garden · in 2 days",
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

  expect(await alerts()).toEqual(["Download failed: Garden · yesterday"]);
  // It says nothing of how the mesh is doing.
  expect(await rows()).toEqual([["Garden", "1 of 1 live", "All working"]]);
  await verdict("Your mesh is working well");
});

test("a mesh whose terms lapsed needs attention though its devices are live", async () => {
  serve([own({ terms_accepted_version: "mesh-1", source_id: null, paused_at: "2026-05-31T12:00:00Z" })], {
    [MESH_ID]: [live(1)],
  });
  server.use(
    http.get(`${API}/terms`, () =>
      HttpResponse.json({ version: "v1", locale: "en", title: "", description: "", statements: [], footnote: "" }),
    ),
  );
  renderApp("/console");

  expect(await rows()).toEqual([["Garden", "1 of 1 live", "Scheduled for deletion | yesterday"]]);
  await verdict("Your mesh needs attention");
});

test("the day's packets are added up, and the total says when a mesh is missing from it", async () => {
  serve([own({ label: "One" }), own({ id: OTHER_MESH_ID, label: "Two" }), own({ id: DEAD_ID, label: "Empty" })], {
    [MESH_ID]: [live(1)],
    [OTHER_MESH_ID]: [live(2)],
    [DEAD_ID]: [],
  });
  let down = true;
  const day = { ...meshStats(MESH_ID).summary, packets: 60, rejected_packets: 10, decoded_packets: 40 };
  server.use(
    http.get(`${API}/readings/meshes/:id/stats`, ({ params }) => {
      if (params.id === OTHER_MESH_ID && down) {
        return HttpResponse.json({ detail: "Unavailable" }, { status: 503 });
      }
      return HttpResponse.json(meshStats(String(params.id), params.id === DEAD_ID ? {} : { summary: day }));
    }),
  );
  const { client } = renderApp("/console");

  expect(await rows()).toEqual([
    ["Empty", null, "No devices on this mesh yet."],
    ["One", "1 of 1 live", "All working"],
    ["Two", "1 of 1 live", "All working"],
  ]);
  await waitFor(() => expect(figure("Packets in 24 hours")).toContain("80% decoded · 1 mesh didn't load"));
  // Only the mesh that did answer, with none, says it had none.
  expect(screen.getAllByText("No packets in 24 hours")).toHaveLength(1);

  down = false;
  await client.refetchQueries();
  await waitFor(() => expect(figure("Packets in 24 hours")).toMatch(/120.*80% decoded$/));
});

test("a request that failed can be repeated without losing what the others gave", async () => {
  let down = true;
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1), downGateway] });
  server.use(
    http.get(`${API}/readings/exports`, () =>
      down ? HttpResponse.json({ detail: "Unavailable" }, { status: 503 }) : HttpResponse.json([]),
    ),
  );
  renderApp("/console");
  expect(await screen.findByText("Your downloads didn't load.")).toBeTruthy();
  expect(await rows()).toEqual([["Garden", "1 of 2 live", "Gateways down | Hill gateway | 2 days ago"]]);

  down = false;
  await userEvent
    .setup({ advanceTimers: vi.advanceTimersByTime })
    .click(screen.getByRole("button", { name: "Try again" }));

  await waitFor(() => expect(screen.queryByText("Your downloads didn't load.")).toBeNull());
  expect(await rows()).toEqual([["Garden", "1 of 2 live", "Gateways down | Hill gateway | 2 days ago"]]);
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
  await verdict("Your mesh is working well");

  vi.setSystemTime(new Date("2026-06-01T13:00:00Z"));
  await client.refetchQueries();

  await verdict("Your mesh needs attention");
  expect(await rows()).toEqual([["Garden", "0 of 1 live", "No device live | 1 hour ago"]]);
});

test("a problem opens the mesh with its devices filtered", async () => {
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
    .click(await screen.findByRole("link", { name: /^Gateways down/ }));

  await waitFor(() => expect(router.state.location.pathname).toBe(`/console/meshes/${MESH_ID}`));
  await screen.findByRole("heading", { level: 2, name: "Devices" });
  const table = await within(document.getElementById("mesh-devices")!).findByRole("grid");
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
