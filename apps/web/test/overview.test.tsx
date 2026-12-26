import type { DataDeletion, DeviceRead, MeshUptimeResponse } from "@mtt/contracts";
import { setLocale } from "@mtt/features/locale/locale";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { loadMessages } from "@/lib/messages";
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
const DEAD_ID = "10000000-0000-4000-8000-000000000004";
const NOW = "2026-06-01T12:00:00Z";
const own = (overrides = {}) => mesh({ owner_id: ME.id, ...overrides });

const FULL_DAYS = [
  { date: "2026-05-31", hours_heard: 24, hours: 24 },
  { date: "2026-06-01", hours_heard: 12, hours: 12 },
];
const uptime = (id: string, days: MeshUptimeResponse["days"] = FULL_DAYS): MeshUptimeResponse => ({
  mesh_id: id,
  generated_at: NOW,
  days,
});
const unavailable = () => HttpResponse.json({ detail: "Unavailable" }, { status: 503 });

/** Devices of each mesh by its id, each mesh heard every hour of today and yesterday. */
function serve(meshes: Array<ReturnType<typeof mesh>>, fleets: Record<string, Array<DeviceRead>> = {}) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(NOW));
  serveShell(meshes);
  const asked: Array<string> = [];
  const devices = Object.entries(fleets).flatMap(([id, fleet]) => fleet.map((row) => ({ ...row, mesh_id: id })));
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ME)),
    http.get(`${API}/readings/exports`, () => HttpResponse.json([])),
    http.get(`${API}/readings/meshes/:id/uptime`, ({ params }) => HttpResponse.json(uptime(String(params.id)))),
    http.get(`${API}/owners/me/devices`, ({ request }) => {
      asked.push(new URL(request.url).search);
      return HttpResponse.json({ devices });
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

/** Each mesh as its name, its state and how many are live. */
async function rows() {
  const list = await screen.findByRole("region", { name: "Your meshes" });
  return within(list)
    .getAllByRole("article")
    .map((cell) => [
      within(cell).getByRole("heading", { level: 3 }).textContent,
      ...[...cell.querySelectorAll(":scope > div:last-child > p")].map((line) => line.textContent),
    ]);
}
/** What the bell lists, each as "what | since when | where". */
async function notices(name: string | RegExp) {
  await user().click(await screen.findByRole("button", { name }));
  return within(await screen.findByRole("dialog", { name: "Notices" }))
    .getAllByRole("link")
    .map(spaced);
}
/** A row's pieces, which only the layout sets apart. */
const spaced = (row: HTMLElement) =>
  [...row.querySelectorAll("span")]
    .filter((piece) => !piece.querySelector("span, svg"))
    .map((piece) => piece.textContent)
    .join(" | ");
const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
/** A figure of all the meshes, with what it says under it. */
const figure = (label: string) => main().getByText(label).closest("div.gap-1")?.textContent;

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
    ["Broken", "Gateways down", "1 of 2 live"],
    ["Dead", "No device live", "0 of 1 live"],
    ["Fine", "All working", "1 of 1 live"],
  ]);
  expect(await notices("Notices: 2 need attention")).toEqual([
    "No device live | 3 hours ago | Dead",
    "Gateways down | 2 days ago | Broken · Hill gateway",
    "Blocked | Fine · Node 2",
  ]);
  // One request for them all, however many the meshes, which the bell and the page share.
  expect(asked).toEqual(["?owned=true"]);
});

test("a mesh with much wrong shows the worst and counts the rest, which the bell lists", async () => {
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
  renderApp("/console");

  expect(await rows()).toEqual([["Garden", "Gateways down and 2 more", "2 of 6 live"]]);
  expect(await notices(/^Notices: 3/)).toContain(
    "Went quiet today | 3 hours ago | Garden · Node 2, Node 3, and 1 more",
  );
});

test("greets the caller by name, as each language splits the day", async () => {
  serve([own()], { [MESH_ID]: [live(1)] });
  const greetings: Array<string | null> = [];
  await loadMessages("es");
  onTestFinished(() => setLocale("en"));
  for (const locale of ["en", "es"] as const) {
    setLocale(locale);
    for (const hour of [5, 6, 12, 18, 20]) {
      vi.setSystemTime(new Date(2026, 5, 1, hour));
      const { unmount } = renderApp("/console");
      greetings.push((await screen.findByRole("heading", { level: 1, name: /, Olu$/ })).textContent);
      unmount();
    }
  }
  expect(greetings.map((text) => text!.replace(", Olu", ""))).toEqual(
    // At 5, 6, 12, 18 and 20 h, first in English.
    [
      "Good evening",
      "Good morning",
      "Good afternoon",
      "Good evening",
      "Good evening",
      "Buenas noches",
      "Buenos días",
      "Buenas tardes",
      "Buenas tardes",
      "Buenas noches",
    ],
  );
});

test("devices that fail to load never read as all being well, not even while they are asked for again", async () => {
  serve([own({ label: "Garden" })]);
  let answer: () => Response | Promise<Response> = unavailable;
  server.use(http.get(`${API}/owners/me/devices`, () => answer()));
  const { client } = renderApp("/console");
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });

  expect(await screen.findByText("Your devices didn't load.")).toBeTruthy();
  expect(await rows()).toEqual([["Garden", ""]]);
  expect(await screen.findByText(/100% with signal/)).toBeTruthy();
  const unsure = () => {
    expect(main().getByText("Your devices didn't load.")).toBeTruthy();
    expect(main().queryByText("Live now")).toBeNull();
    expect(screen.getByRole("button", { name: "Notices. Not everything could be checked" })).toBeTruthy();
  };
  unsure();

  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  answer = () => held.then(() => HttpResponse.json({ devices: [live(1)] }));
  await user().click(main().getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(client.isFetching()).toBe(1));
  unsure();

  release();
  await waitFor(async () => expect(await rows()).toEqual([["Garden", "All working", "1 of 1 live"]]));
  expect(main().queryByText("Your devices didn't load.")).toBeNull();
});

test("the last 90 days are a bar each, by how much of the day was heard", async () => {
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] });
  server.use(
    http.get(`${API}/readings/meshes/:id/uptime`, () =>
      HttpResponse.json(
        uptime(MESH_ID, [
          { date: "2026-05-29", hours_heard: 3, hours: 3 },
          { date: "2026-05-30", hours_heard: 0, hours: 24 },
          { date: "2026-05-31", hours_heard: 23, hours: 24 },
          { date: "2026-06-01", hours_heard: 12, hours: 12 },
        ]),
      ),
    ),
  );
  renderApp("/console");

  // 38 of 63 hours is 60.317%.
  const summary = await screen.findByText(/60\.3% with signal/);
  const bars = [...summary.previousElementSibling!.children].map(
    (bar) => bar.className.match(/bg-([a-z]+-[a-z0-9]+)/)![1],
  );
  expect(bars).toHaveLength(90);
  expect(bars.slice(-5)).toEqual(["separator-border", "status-lime", "accent-500", "status-orange", "status-lime"]);
});

test("a mesh that lost one hour is not said to have had signal all the time", async () => {
  serve([own()], { [MESH_ID]: [live(1)] });
  const days = Array.from({ length: 90 }, (_, index) => ({
    date: new Date(Date.parse("2026-03-04") + index * 86_400_000).toISOString().slice(0, 10),
    hours_heard: index ? 24 : 23,
    hours: 24,
  }));
  server.use(http.get(`${API}/readings/meshes/:id/uptime`, () => HttpResponse.json(uptime(MESH_ID, days))));
  renderApp("/console");

  expect(await screen.findByText(/99\.9% with signal/)).toBeTruthy();
});

test("an operator sees their own sources that are down, and only a superuser's page asks for deletions", async () => {
  serve([own()], { [MESH_ID]: [live(1)] });
  let deletionsAsked = false;
  server.use(
    http.get(`${API}/data-deletions`, () => {
      deletionsAsked = true;
      return HttpResponse.json([]);
    }),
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

  expect(await notices(/^Notices: 2/)).toEqual(["Source paused | 2 days ago | Lapsed", "Source disconnected | Cut"]);
  expect(deletionsAsked).toBe(false);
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

  expect(await notices(/^Notices: 3/)).toEqual([
    "Deletion overdue | 12 days ago | Garden",
    `Readings deleted soon | in 23 hours | ${OTHER_MESH_ID}`,
    "Readings deleted soon | in 2 days | Garden",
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

  // It says nothing of how the mesh is doing.
  expect(await rows()).toEqual([["Garden", "All working", "1 of 1 live"]]);
  expect(await notices(/^Notices: 1/)).toEqual(["Download failed | yesterday | Garden"]);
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

  expect(await rows()).toEqual([["Garden", "Scheduled for deletion", "1 of 1 live"]]);
});

test("counts the meshes, nodes and gateways, and leaves blocked devices out of the ratio", async () => {
  serve([own({ label: "One" }), own({ id: OTHER_MESH_ID, label: "Two" }), own({ id: DEAD_ID, label: "Empty" })], {
    [MESH_ID]: [live(1), live(2, { last_seen: null }), live(3, { is_allowed: false }), downGateway],
    [OTHER_MESH_ID]: [live(4), live(5, { is_gateway: true })],
    [DEAD_ID]: [],
  });
  renderApp("/console");

  await rows();
  await waitFor(() => expect(figure("Meshes")).toMatch(/3.*2 with devices live$/));
  expect(figure("Nodes")).toMatch(/4.*2 live · 1 silent · 1 blocked$/);
  expect(figure("Gateways")).toMatch(/2.*1 live · 1 silent$/);
  expect(figure("Live now")).toMatch(/60%.*3 live · 2 silent$/);
});

test("a mesh that sent nothing says so, and one whose figures fail does not", async () => {
  serve([own({ label: "Mute" }), own({ id: OTHER_MESH_ID, label: "Lost" })], {
    [MESH_ID]: [live(1)],
    [OTHER_MESH_ID]: [live(2)],
  });
  server.use(
    http.get(`${API}/readings/meshes/:id/uptime`, ({ params }) =>
      params.id === OTHER_MESH_ID ? unavailable() : HttpResponse.json(uptime(MESH_ID, [])),
    ),
  );
  renderApp("/console");

  await rows();
  expect(await screen.findAllByText("No packets in 90 days")).toHaveLength(1);
  expect(await screen.findAllByText("The last 90 days didn't load")).toHaveLength(1);
});

test("the map tab offers the meshes that have a device placed", async () => {
  const placed = { latitude: 41.4, longitude: 2.2 };
  serve([own({ label: "One" }), own({ id: OTHER_MESH_ID, label: "Two" }), own({ id: DEAD_ID, label: "Nowhere" })], {
    [MESH_ID]: [live(1, placed)],
    [OTHER_MESH_ID]: [live(2, placed)],
    [DEAD_ID]: [live(3)],
  });
  renderApp("/console?tab=map");

  await user().click(await screen.findByRole("combobox", { name: "Mesh" }));
  expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([
    "All meshes",
    "One",
    "Two",
  ]);
});

test("the bell says it could not check everything, and asks again", async () => {
  let down = true;
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] });
  server.use(http.get(`${API}/readings/exports`, () => (down ? unavailable() : HttpResponse.json([]))));
  renderApp("/console");
  await user().click(await screen.findByRole("button", { name: "Notices. Not everything could be checked" }));
  const list = within(await screen.findByRole("dialog", { name: "Notices" }));
  expect(list.getByText("Your downloads didn't load.")).toBeTruthy();
  expect(list.queryByText("Nothing needs your attention.")).toBeNull();

  down = false;
  await user().click(list.getByRole("button", { name: "Try again" }));

  expect(await list.findByText("Nothing needs your attention.")).toBeTruthy();
  expect(list.queryByText("Your downloads didn't load.")).toBeNull();
});

test("a caller with no mesh of their own is sent to the list", async () => {
  const asked = serve([]);
  renderApp("/console");

  expect(await screen.findByRole("heading", { level: 2, name: "You have no meshes yet" })).toBeTruthy();
  expect(asked).toEqual([]);
  expect(main().getByRole("link", { name: "Go to meshes" }).getAttribute("href")).toBe("/console/meshes");
});

test("devices go silent as time passes, though the API sends the same list again", async () => {
  serve([own()], { [MESH_ID]: [live(1, { name: "Hill gateway", is_gateway: true })] });
  const { client } = renderApp("/console");
  expect(await rows()).toEqual([["Garden", "All working", "1 of 1 live"]]);

  vi.setSystemTime(new Date("2026-06-01T13:00:00Z"));
  await client.refetchQueries();

  await waitFor(async () => expect(await rows()).toEqual([["Garden", "No device live", "0 of 1 live"]]));
});

test("a notice opens the mesh with its devices filtered, from any page", async () => {
  serve([own()], { [MESH_ID]: [live(1), downGateway] });
  server.use(
    http.get(`${API}/protocols`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/${MESH_ID}`, () => HttpResponse.json(own())),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () => HttpResponse.json([live(1), downGateway])),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/readings/meshes/${MESH_ID}/stats`, () => HttpResponse.json({}, { status: 503 })),
  );
  const { router } = renderApp("/console/csv-downloads");
  await user().click(await screen.findByRole("button", { name: "Notices: 1 needs attention" }));
  await user().click(await screen.findByRole("link", { name: /^Gateways down/ }));

  await waitFor(() => expect(router.state.location.pathname).toBe(`/console/meshes/${MESH_ID}`));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Notices" })).toBeNull());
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
  const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(trail).getByText("Devices")).toBeTruthy();
  expect(within(trail).queryByText("Home")).toBeNull();
});
