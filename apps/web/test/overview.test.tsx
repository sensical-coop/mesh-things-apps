import type { DeviceRead, MeshUptimeResponse, OwnerRead } from "@mtt/contracts";
import { setLocale } from "@mtt/features/locale/locale";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, onTestFinished, test, vi } from "vitest";
import { loadMessages } from "@/lib/messages";
import { freezeDate } from "./clock.ts";
import {
  deletion,
  device,
  devicesPage,
  exportRow,
  mesh,
  MESH_ID,
  OTHER_MESH_ID,
  serveConsole,
  STRANGER_ID,
} from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { operatorProfile, ownerProfile, superuserProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, problem, server } from "./server.ts";

const ME = ownerProfile();
const DEAD_ID = uuidOf(1, 4);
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

/** Devices of each mesh by its id, each mesh heard every hour of today and yesterday. */
function serve(
  meshes: Array<ReturnType<typeof mesh>>,
  fleets: Record<string, Array<DeviceRead>> = {},
  me: OwnerRead = ME,
) {
  freezeDate(NOW);
  serveConsole({ me, meshes, selfHosted: true });
  const asked: Array<string> = [];
  const devices = Object.entries(fleets).flatMap(([id, fleet]) => fleet.map((row) => ({ ...row, mesh_id: id })));
  server.use(
    http.get(`${API}/readings/meshes/:id/uptime`, ({ params }) => HttpResponse.json(uptime(String(params.id)))),
    http.get(`${API}/owners/me/devices`, ({ request }) => {
      asked.push(new URL(request.url).search);
      return HttpResponse.json({ devices });
    }),
  );
  return asked;
}

const live = (n: number, overrides: Partial<DeviceRead> = {}) =>
  device({
    uuid: uuidOf(2, n),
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
      ...within(cell)
        .getAllByRole("paragraph")
        .map((line) => line.textContent)
        .filter((text) => !/^(90 days ago|No packets in|The last 90 days)/.test(text!)),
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
  within(row)
    .getAllByText(/./)
    .map((piece) => piece.textContent)
    .join(" | ");
const user = () => userEvent.setup();
/** A figure of all the meshes, with what it says under it. */
const figure = (label: string) => main().getByRole("group", { name: label }).textContent;

test("lists what is wrong across the caller's own meshes, the healthy ones last", async () => {
  const asked = serve(
    [
      own({ label: "Fine" }),
      own({ id: OTHER_MESH_ID, label: "Broken" }),
      own({ id: DEAD_ID, label: "Dead" }),
      mesh({ id: uuidOf(1, 3), label: "Theirs", owner_id: STRANGER_ID, is_public: true }),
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
    ["Dead", "No live devices", "0 of 1 live"],
    ["Fine", "All working", "1 of 1 live"],
  ]);
  expect(await notices("Notices: 2 need attention")).toEqual([
    "No live devices | 3 hours ago | Dead",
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
    "Recently offline | 3 hours ago | Garden · Node 2, Node 3, and 1 more",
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
  let answer: () => Response | Promise<Response> = () => problem(503);
  server.use(http.get(`${API}/owners/me/devices`, () => answer()));
  const { client } = renderApp("/console");

  expect(await screen.findByText("We couldn't load your devices. Try again.")).toBeTruthy();
  expect(await rows()).toEqual([["Garden", ""]]);
  expect(await screen.findByText(/100% with signal/)).toBeTruthy();
  const unsure = () => {
    expect(main().getByText("We couldn't load your devices. Try again.")).toBeTruthy();
    expect(main().queryByText("Live now")).toBeNull();
    expect(screen.getByRole("button", { name: "Notices. Something went wrong" })).toBeTruthy();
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
  expect(main().queryByText("We couldn't load your devices. Try again.")).toBeNull();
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
  const bars = [...summary.previousElementSibling!.children];
  expect(bars).toHaveLength(90);
  const reads = [
    "May 28 · No data",
    "May 29 · 3 of 3 hours with signal",
    "May 30 · 0 of 24 hours with signal",
    "May 31 · 23 of 24 hours with signal",
    "Jun 1 · 12 of 12 hours with signal",
  ];
  for (const [index, bar] of bars.slice(-5).entries()) {
    await user().hover(bar);
    expect(await screen.findByText(reads[index]!)).toBeTruthy();
  }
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
  serve([own()], { [MESH_ID]: [live(1)] }, operatorProfile());
  let deletionsAsked = false;
  server.use(
    http.get(`${API}/data-deletions`, () => {
      deletionsAsked = true;
      return HttpResponse.json([]);
    }),
    http.get(`${API}/sources`, () =>
      HttpResponse.json([
        source({ id: uuidOf(5, 1), label: "Cut", status: "disconnected" }),
        source({
          id: uuidOf(5, 2),
          label: "Lapsed",
          status: "paused",
          paused_at: "2026-05-30T12:00:00Z",
        }),
        source({ id: uuidOf(5, 3), label: "Up" }),
        source({ id: uuidOf(5, 4), status: "disconnected", created_by_id: STRANGER_ID }),
      ]),
    ),
  );
  renderApp("/console");

  expect(await notices(/^Notices: 2/)).toEqual(["Source paused | 2 days ago | Lapsed", "Source disconnected | Cut"]);
  expect(deletionsAsked).toBe(false);
});

test("a superuser sees the deletions due within two days and any that is overdue", async () => {
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] }, superuserProfile());
  server.use(
    http.get(`${API}/sources`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () =>
      HttpResponse.json([
        deletion({ id: uuidOf(6, 2), delete_after: "2026-06-03T10:00:00Z" }),
        deletion({ mesh_id: OTHER_MESH_ID }),
        deletion({ id: uuidOf(6, 3), delete_after: "2026-06-04T12:00:00Z" }),
        deletion({ id: uuidOf(6, 4), delete_after: "2026-05-20T12:00:00Z" }),
      ]),
    ),
  );
  renderApp("/console");

  expect(await notices(/^Notices: 3/)).toEqual([
    "Deletion overdue | 12 days ago | Garden",
    `Readings to be deleted soon | tomorrow | ${OTHER_MESH_ID}`,
    "Readings to be deleted soon | in 2 days | Garden",
  ]);
});

test("a failed download is listed until it is asked for again or a week goes by", async () => {
  serve([own({ label: "Garden" })], { [MESH_ID]: [live(1)] });
  const failed = { status: "failed" as const, finished_at: null };
  server.use(
    http.get(`${API}/readings/exports`, () =>
      HttpResponse.json([
        exportRow({ id: uuidOf(3, 1), created_at: "2026-05-31T12:00:00Z", ...failed }),
        exportRow({
          id: uuidOf(3, 2),
          format: "parquet",
          created_at: "2026-05-31T11:00:00Z",
          ...failed,
        }),
        exportRow({
          id: uuidOf(3, 3),
          format: "parquet",
          created_at: "2026-05-31T12:00:00Z",
        }),
        exportRow({
          id: uuidOf(3, 4),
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
  await waitFor(() => expect(figure("Meshes")).toMatch(/3.*2 with live devices$/));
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
      params.id === OTHER_MESH_ID ? problem(503) : HttpResponse.json(uptime(MESH_ID, [])),
    ),
  );
  renderApp("/console");

  await rows();
  expect(await screen.findAllByText("No packets in 90 days")).toHaveLength(1);
  expect(await screen.findAllByText("We couldn't load the last 90 days")).toHaveLength(1);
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
  server.use(http.get(`${API}/readings/exports`, () => (down ? problem(503) : HttpResponse.json([]))));
  renderApp("/console");
  await user().click(await screen.findByRole("button", { name: "Notices. Something went wrong" }));
  const list = within(await screen.findByRole("dialog", { name: "Notices" }));
  expect(list.getByText("We couldn't load your downloads.")).toBeTruthy();
  expect(list.queryByText("Everything OK.")).toBeNull();

  down = false;
  await user().click(list.getByRole("button", { name: "Try again" }));

  expect(await list.findByText("Everything OK.")).toBeTruthy();
  expect(list.queryByText("We couldn't load your downloads.")).toBeNull();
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

  await waitFor(async () => expect(await rows()).toEqual([["Garden", "No live devices", "0 of 1 live"]]));
});

test("a notice opens the mesh with its devices filtered, from any page", async () => {
  serve([own()], { [MESH_ID]: [live(1), downGateway] });
  server.use(
    http.get(`${API}/meshes/${MESH_ID}`, () => HttpResponse.json(own())),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () => HttpResponse.json([live(1), downGateway])),
    http.get(`${API}/readings/meshes/${MESH_ID}/stats`, () => HttpResponse.json({}, { status: 503 })),
  );
  const { router } = renderApp("/console/csv-downloads");
  await user().click(await screen.findByRole("button", { name: "Notices: 1 needs attention" }));
  await user().click(await screen.findByRole("link", { name: /^Gateways down/ }));

  await waitFor(() => expect(router.state.location.pathname).toBe(`/console/meshes/${MESH_ID}`));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Notices" })).toBeNull());
  await screen.findByRole("heading", { level: 2, name: "Devices" });
  const table = await within(screen.getByRole("tabpanel", { name: "Devices" })).findByRole("grid");
  expect(await within(table).findByText("Hill gateway")).toBeTruthy();
  await waitFor(() => expect(within(table).queryByText("Node 1")).toBeNull());
});

test("only the page itself is current in the navigation, never the home it sits under", async () => {
  serve([own()], { [MESH_ID]: [] });
  server.use(http.get(`${API}/devices`, ({ request }) => devicesPage([], request)));
  renderApp("/console/devices");

  const nav = await screen.findByRole("navigation", { name: "Primary" });
  expect(within(nav).getByRole("link", { name: "Devices" }).getAttribute("aria-current")).toBe("page");
  expect(within(nav).getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
  const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(trail).getByText("Devices")).toBeTruthy();
  expect(within(trail).queryByText("Home")).toBeNull();
});

test("the footer stays outside what scrolls and links to the service's pages", async () => {
  serve([own()]);
  renderApp("/console");

  const footer = await screen.findByRole("contentinfo");
  expect(document.querySelector("#console-scroll")?.contains(footer)).toBe(false);
  const links = within(footer)
    .getAllByRole("link")
    .map((link) => [link.getAttribute("aria-label") ?? link.textContent, link.getAttribute("href")]);
  expect(links).toEqual([
    ["Mesh Things × Sensical", "https://sensical.es"],
    ["Status", "https://status.sensical.es"],
    ["Docs", "/docs"],
    ["OpenAPI", `${API}/docs`],
    ["GitHub", "https://github.com/sensical-coop/mesh-things"],
    ["Contact", "/#contact"],
    ["Terms", "/terms"],
  ]);
  await screen.findByRole("heading", { level: 1 });
});
