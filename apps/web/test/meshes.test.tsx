import type { DeviceRead, Mesh, OwnerRead, OwnerPublic, Protocol } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh as meshFixture, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { chooseRowAction, renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const OTHER = ownerProfile({ id: "00000000-0000-4000-8000-000000000002", name: "Ada", email: "ada@example.test" });

/** A mesh as its owner sees it, with the settings the page shows. */
const mesh = (overrides: Partial<Mesh> = {}): Mesh =>
  meshFixture({
    psk_b64: "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=",
    label: null,
    is_public: false,
    source_id: null,
    terms_accepted_version: "mesh-1",
    terms_expires_at: null,
    paused_at: null,
    discover_gateways: false,
    protocol: "2.8",
    ...overrides,
  });

const PROTOCOLS: Array<Protocol> = [
  { version: "2.8", status: "current", sunset: null, source_ref: "v2.8", is_default: true },
  { version: "2.7", status: "sunset", sunset: "2026-01-01", source_ref: "v2.7", is_default: false },
];

/** The routes the meshes page calls; `/terms` answers 404, like a self-hosted instance with no terms. */
function serve(me: OwnerRead, meshes: Array<Mesh>) {
  serveShell(meshes);
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/owners`, () =>
      HttpResponse.json(
        [ME, OTHER].map(({ id, name }): OwnerPublic => ({ id, name, created_at: "2026-01-01T00:00:00Z" })),
      ),
    ),
    http.get(`${API}/protocols`, () => HttpResponse.json(PROTOCOLS)),
    // The shell of a superuser also asks what awaits their decision.
    http.get(`${API}/sources`, () => HttpResponse.json([])),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
  );
}

async function openCreateDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Create mesh" }));
  const dialog = await screen.findByRole("dialog");
  return { user, dialog };
}

test("lists the owner's meshes, showing the label over the channel ID", async () => {
  serve(ME, [mesh({ label: "Garden" }), mesh({ id: "10000000-0000-4000-8000-000000000002", channel_id: "Roof" })]);
  renderApp("/console/meshes");

  expect(await screen.findByText("Garden")).toBeTruthy();
  // Without a label the channel ID is the title, and the channel column repeats it.
  expect(screen.getAllByText("Roof")).toHaveLength(2);
  // The channel column still names the channel behind a label.
  expect(screen.getByText("LongFast")).toBeTruthy();
});

test("each mesh says Public or Private in the Access column", async () => {
  serve(ME, [
    mesh({ label: "Garden", is_public: true }),
    mesh({ id: "10000000-0000-4000-8000-000000000002", label: "Harbour" }),
  ]);
  renderApp("/console/meshes");

  await screen.findByText("Garden");
  const column = screen.getAllByRole("columnheader").findIndex((header) => header.textContent === "Access");
  const access = (label: string) =>
    within(screen.getByText(label).closest("tr") as HTMLElement).getAllByRole("cell")[column]?.textContent;
  expect(access("Garden")).toBe("Public");
  expect(access("Harbour")).toBe("Private");
});

test("creating a mesh sends the typed fields and opens the new mesh", async () => {
  serve(ME, []);
  const sent: Array<unknown> = [];
  const created = mesh({ id: "10000000-0000-4000-8000-0000000000aa", channel_id: "Fresh" });
  serveDetail(created);
  server.use(
    http.post(`${API}/meshes`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(created, { status: 201 });
    }),
  );
  const { router } = renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Label"), "  Garden  ");
  await user.type(within(dialog).getByLabelText("Channel ID"), " Fresh ");
  await user.type(within(dialog).getByLabelText("PSK"), "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=");
  await user.click(within(dialog).getByRole("button", { name: "Create mesh" }));

  await expect.poll(() => router.state.location.pathname).toBe(`/console/meshes/${created.id}`);
  expect(sent).toEqual([
    {
      channel_id: "Fresh",
      psk_b64: "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=",
      label: "Garden",
      discover_gateways: false,
      terms_locale: "en",
    },
  ]);
});

test("a DRF 400 on create shows the field's message and keeps the dialog open", async () => {
  serve(ME, []);
  server.use(http.post(`${API}/meshes`, () => HttpResponse.json({ psk_b64: ["Not valid base64."] }, { status: 400 })));
  const { router } = renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Channel ID"), "Fresh");
  await user.type(within(dialog).getByLabelText("PSK"), "%%%");
  await user.click(within(dialog).getByRole("button", { name: "Create mesh" }));

  expect(await within(dialog).findByText("Not valid base64.")).toBeTruthy();
  expect(within(dialog).getByText(/The mesh was not created/)).toBeTruthy();
  expect(router.state.location.pathname).toBe("/console/meshes");
});

test("a member cannot turn on gateway discovery with a default PSK, and the form blocks submit", async () => {
  serve(ME, []);
  renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("PSK"), "AQ==");
  await user.click(within(dialog).getByRole("checkbox", { name: "Add gateways automatically" }));

  expect(await within(dialog).findByText(/Only operators can enable automatic discovery/)).toBeTruthy();
  expect((within(dialog).getByRole("button", { name: "Create mesh" }) as HTMLButtonElement).disabled).toBe(true);
});

test("a custom PSK leaves gateway discovery available to a member", async () => {
  serve(ME, []);
  renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("PSK"), "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=");
  await user.click(within(dialog).getByRole("checkbox", { name: "Add gateways automatically" }));

  expect(within(dialog).queryByText(/Only operators can enable automatic discovery/)).toBeNull();
  expect((within(dialog).getByRole("button", { name: "Create mesh" }) as HTMLButtonElement).disabled).toBe(false);
});

test("the protocol choice offers the current version but not one past its sunset", async () => {
  serve(ME, []);
  renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.click(await within(dialog).findByRole("combobox", { name: /Meshtastic protocol/ }));

  expect(await screen.findByRole("option", { name: "2.8 · Current" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: /2\.7/ })).toBeNull();
});

test("a member edits their own mesh: the PSK is sent only when typed", async () => {
  const own = mesh({ label: "Garden" });
  serve(ME, [own]);
  const sent: Array<unknown> = [];
  server.use(
    http.put(`${API}/meshes/${own.id}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(own);
    }),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await chooseRowAction(user, "Edit mesh");
  const dialog = await screen.findByRole("dialog");
  const label = within(dialog).getByLabelText("Label");
  await user.clear(label);
  await user.type(label, "Terrace");
  await user.click(within(dialog).getByRole("button", { name: "Save mesh" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ label: "Terrace", channel_id: "LongFast", is_public: false, terms_locale: "en" });
});

test("someone else's public mesh is listed with no edit or delete", async () => {
  serve(ME, [
    mesh({ owner_id: OTHER.id, is_public: true, source_id: undefined, psk_b64: undefined, channel_id: "Shared" }),
  ]);
  renderApp("/console/meshes");

  expect((await screen.findAllByText("Shared")).length).toBeGreaterThan(0);
  expect(await screen.findByText("Ada")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Shared" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Actions for Shared" })).toBeNull();
});

test("a superuser can edit a mesh owned by someone else", async () => {
  serve(ownerProfile({ is_superuser: true }), [mesh({ owner_id: OTHER.id, channel_id: "Theirs" })]);
  renderApp("/console/meshes");

  expect((await screen.findAllByText("Theirs")).length).toBeGreaterThan(0);
  await userEvent.setup().click(await screen.findByRole("button", { name: "Actions for Theirs" }));
  expect(await screen.findByRole("menuitem", { name: "Edit mesh" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Delete mesh" })).toBeTruthy();
});

test("an operator stores every device of a mesh from the list, which never loads every device", async () => {
  const everyDevice: Array<string> = [];
  const saved: Array<unknown> = [];
  serve(ownerProfile({ role: "operator" }), [mesh({ device_count: 2, archived_device_count: 1 })]);
  server.use(
    http.get(`${API}/devices`, ({ request }) => {
      everyDevice.push(request.url);
      return HttpResponse.json([]);
    }),
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      HttpResponse.json([
        device({ archive_enabled: true }),
        device({ uuid: "20000000-0000-4000-8000-000000000002", archive_enabled: false }),
      ]),
    ),
    http.put(`${API}/devices/:uuid`, async ({ params, request }) => {
      saved.push([params.uuid, await request.json()]);
      return HttpResponse.json(device());
    }),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await chooseRowAction(user, /^S3 storage/);
  await user.click(await screen.findByRole("button", { name: "Store all 2 devices" }));

  await expect.poll(() => saved).toEqual([["20000000-0000-4000-8000-000000000002", { archive_enabled: true }]]);
  expect(everyDevice).toEqual([]);
});

test("the mesh storage dialog counts from the loaded devices when the list's counts are stale", async () => {
  serve(ownerProfile({ role: "operator" }), [mesh({ device_count: 2, archived_device_count: 1 })]);
  server.use(
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      HttpResponse.json([
        device({ archive_enabled: false }),
        device({ uuid: "20000000-0000-4000-8000-000000000002", archive_enabled: false }),
      ]),
    ),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await chooseRowAction(user, /^S3 storage/);

  expect(await screen.findByRole("button", { name: "Store all 2 devices" })).toBeTruthy();
  await expect.poll(() => screen.queryByRole("button", { name: "Stop storing all" })).toBeNull();
});

test("the mesh storage dialog says when the devices fail to load, and loads them again on retry", async () => {
  let failing = true;
  serve(ownerProfile({ role: "operator" }), [mesh({ device_count: 1, archived_device_count: 0 })]);
  server.use(
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      failing
        ? HttpResponse.json({ detail: "Unavailable" }, { status: 503 })
        : HttpResponse.json([device({ archive_enabled: false })]),
    ),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await chooseRowAction(user, /^S3 storage/);
  expect(await screen.findByText("Couldn't load the mesh's devices.")).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Store all 1 device" }).disabled).toBe(true);

  failing = false;
  await user.click(screen.getByRole("button", { name: "Try again" }));

  await expect.poll(() => screen.queryByText("Couldn't load the mesh's devices.")).toBeNull();
  await expect
    .poll(() => screen.getByRole<HTMLButtonElement>("button", { name: "Store all 1 device" }).disabled)
    .toBe(false);
});

/** The routes the mesh page's overview calls, with a quiet day of traffic. */
function serveDetail(own: Mesh, devices: Array<DeviceRead> = []) {
  server.use(
    http.get(`${API}/meshes/${own.id}`, () => HttpResponse.json(own)),
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json(devices)),
    http.get(`${API}/meshes/${own.id}/links`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/${own.id}/traceroutes`, () => HttpResponse.json([])),
    http.get(`${API}/readings/meshes/${own.id}/stats`, () =>
      HttpResponse.json({
        mesh_id: own.id,
        range: "24h",
        window: "15m",
        activity_window: "1h",
        hourly_start: "2026-01-01T00:00:00Z",
        generated_at: "2026-01-02T00:00:00Z",
        summary: {
          active_nodes: 0,
          bytes: 0,
          channel_utilization_mean: null,
          channel_utilization_peak: null,
          decoded_packets: 0,
          packets: 0,
          receptions: 0,
          receptions_per_packet: null,
          rejected_packets: 0,
        },
        traffic: [],
        airtime: [],
        nodes: [],
        gateways: [],
        hops: [],
        signal: { snr: [], rssi: [] },
        gateway_pairs: [],
        relays: [],
        activity: { nodes: [], gateways: [] },
      }),
    ),
  );
}

test("the PSK stays hidden behind the channel key until Show is pressed", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Channel key" }));
  await screen.findByRole("button", { name: "Show" });
  expect(screen.queryByText(own.psk_b64!)).toBeNull();

  await user.click(screen.getByRole("button", { name: "Show" }));

  expect(await screen.findByText(own.psk_b64!)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Hide" })).toBeTruthy();
});

test("a mesh whose key the caller can't see offers no channel key", async () => {
  // The API leaves the key out for a mesh the caller can't see it on.
  const own = mesh({ label: "Garden", psk_b64: undefined });
  serve(ME, [own]);
  serveDetail(own);
  renderApp(`/console/meshes/${own.id}`);

  // The label is the title, so the header names the channel.
  expect(await screen.findByText("LongFast")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Channel key" })).toBeNull();
});

test("a problem opens the Devices tab with its devices, and only those", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own, [
    device({ mesh_id: own.id, name: "Roof sensor", last_seen: new Date().toISOString() }),
    device({
      uuid: "20000000-0000-4000-8000-000000000003",
      node_id: 103,
      mesh_id: own.id,
      name: "Barn gateway",
      is_gateway: true,
      last_seen: new Date().toISOString(),
    }),
    device({
      uuid: "20000000-0000-4000-8000-000000000002",
      node_id: 102,
      mesh_id: own.id,
      name: "Hill gateway",
      is_gateway: true,
      last_seen: "2026-01-01T00:00:00Z",
    }),
  ]);
  const { router } = renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await screen.findByRole("button", { name: "Gateways down" });
  // The count of the last 24 hours agrees with the problem above it.
  expect(await screen.findByText("1 of 2 gateways live")).toBeTruthy();
  expect(document.getElementById("mesh-devices")).toBeNull();

  // Whatever the table was narrowed to before, the row's devices are what it shows.
  await user.click(screen.getByRole("tab", { name: "Devices" }));
  await user.click(await screen.findByRole("tab", { name: /Live ?2/ }));
  await user.click(screen.getByRole("tab", { name: "Overview" }));
  await user.click(await screen.findByRole("button", { name: "Gateways down" }));
  await waitFor(() => expect(document.activeElement?.id).toBe("mesh-devices"));
  const table = within(document.getElementById("mesh-devices")!).getByRole("grid");

  // The table filters on a debounced query.
  await waitFor(() => expect(within(table).queryByText("Roof sensor")).toBeNull());
  await waitFor(() => expect(within(table).queryByText("Barn gateway")).toBeNull());
  expect(within(table).getByText("Hill gateway")).toBeTruthy();
  await waitFor(() =>
    expect(router.state.location.search).toEqual({ tab: "devices", problem: "has_any_of:gatewaysDown" }),
  );

  // The radio state is the tab beside the filters, whose counts follow them.
  expect(await screen.findByRole("tab", { name: /All ?1/, selected: true })).toBeTruthy();
});

test("devices that don't load are said to have failed once, with no verdict on the mesh", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  server.use(
    http.get(`${API}/meshes/:id/devices`, () => HttpResponse.json({ detail: "Unavailable" }, { status: 503 })),
  );
  renderApp(`/console/meshes/${own.id}`);

  expect(await screen.findByText("Devices didn't load.")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Needs attention" })).toBeNull();
  expect(screen.queryByText(/Register coordinates/)).toBeNull();

  await userEvent.setup().click(screen.getByRole("tab", { name: "Devices" }));
  await waitFor(() => expect(document.getElementById("mesh-devices")).toBeTruthy());
  expect(screen.queryByText("Gateways down")).toBeNull();
});

test("the Devices tab counts its devices as the table's filters do", async () => {
  const own = mesh();
  const now = new Date().toISOString();
  const seen = (id: number, overrides: Partial<DeviceRead>) =>
    device({ uuid: `20000000-0000-4000-8000-00000000000${id}`, node_id: 100 + id, mesh_id: own.id, ...overrides });
  serve(ME, [own]);
  serveDetail(own, [
    seen(1, { last_seen: now }),
    seen(2, { last_seen: now, is_gateway: true }),
    seen(3, { last_seen: null, is_gateway: true }),
    seen(4, { last_seen: "2026-01-01T00:00:00Z", is_allowed: false }),
    seen(5, { last_seen: new Date(Date.now() - 12 * 3_600_000).toISOString(), publish_interval_seconds: 60 }),
  ]);
  renderApp(`/console/meshes/${own.id}?tab=devices`);

  // The overview stays mounted, hidden, with some of the same words.
  const panel = await screen.findByRole("tabpanel", { name: "Devices" });
  const kpi = async (hint: string) => (await within(panel).findByText(hint)).parentElement?.textContent;
  expect(await kpi("of 5 devices")).toMatch(/^Live2/);
  // The device never heard and the one of January; the third went silent today.
  expect(await kpi("2 for over a day")).toMatch(/^Silent3/);
  expect(await kpi("of 2 gateways")).toMatch(/^Gateways down1/);
  expect(await kpi("Their packets are dropped.")).toMatch(/^Blocked1/);
  expect(screen.getByRole("tab", { name: /Live ?2/ })).toBeTruthy();
  expect(screen.getByRole("tab", { name: /Silent ?3/ })).toBeTruthy();
});

test("a mesh with no devices says so on the overview", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  renderApp(`/console/meshes/${own.id}`);

  expect(await screen.findByText("Register a node or gateway to start decoding traffic.")).toBeTruthy();
});
