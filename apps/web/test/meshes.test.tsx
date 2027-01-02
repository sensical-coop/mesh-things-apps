import type { DeviceRead, Mesh, OwnerRead, OwnerPublic, Protocol, Terms } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { freezeDate } from "./clock.ts";
import { OTHER_OWNER_ID, device, mesh as meshFixture, meshStats, serveConsole } from "./fixtures-data.ts";
import { operatorProfile, ownerProfile, superuserProfile, uuidOf } from "./fixtures.ts";
import { chooseRowAction, renderApp, rowOf } from "./render.tsx";
import { API, problem, record, server } from "./server.ts";

const NOW = "2026-06-01T12:00:00Z";
const ME = ownerProfile();
const OTHER = ownerProfile({ id: OTHER_OWNER_ID, name: "Ada", email: "ada@example.test" });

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

/** The routes the meshes page calls, on a self-hosted instance with no terms. */
function serve(me: OwnerRead, meshes: Array<Mesh>) {
  serveConsole({ me, meshes, selfHosted: true });
  server.use(
    http.get(`${API}/owners`, () =>
      HttpResponse.json(
        [ME, OTHER].map(({ id, name }): OwnerPublic => ({ id, name, created_at: "2026-01-01T00:00:00Z" })),
      ),
    ),
    http.get(`${API}/protocols`, () => HttpResponse.json(PROTOCOLS)),
  );
}

async function openCreateDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Create mesh" }));
  const dialog = await screen.findByRole("dialog");
  return { user, dialog };
}

test("lists the owner's meshes, showing the label over the channel ID", async () => {
  serve(ME, [mesh({ label: "Garden" }), mesh({ id: uuidOf(1, 2), channel_id: "Roof" })]);
  renderApp("/console/meshes");

  expect(await screen.findByText("Garden")).toBeTruthy();
  // Without a label the channel ID is the title, and the channel column repeats it.
  expect(screen.getAllByText("Roof")).toHaveLength(2);
  // The channel column still names the channel behind a label.
  expect(screen.getByText("LongFast")).toBeTruthy();
});

test("each mesh says Public or Private in the Access column", async () => {
  serve(ME, [mesh({ label: "Garden", is_public: true }), mesh({ id: uuidOf(1, 2), label: "Harbour" })]);
  renderApp("/console/meshes");

  await screen.findByText("Garden");
  const column = screen.getAllByRole("columnheader").findIndex((header) => header.textContent === "Access");
  const access = (label: string) => within(rowOf(new RegExp(label))).getAllByRole("cell")[column]?.textContent;
  expect(access("Garden")).toBe("Public");
  expect(access("Harbour")).toBe("Private");
});

test("creating a mesh sends the typed fields and opens the new mesh, ready to connect a gateway", async () => {
  serve(ME, []);
  const created = mesh({ id: uuidOf(1, 170), channel_id: "Fresh" });
  serveDetail(created);
  server.use(http.get(`${API}/meshes/${created.id}/gateway-broker`, () => problem(404)));
  const sent = record("post", "/meshes", () => HttpResponse.json(created, { status: 201 }));
  const { router } = renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Label"), "  Garden  ");
  await user.type(within(dialog).getByLabelText("Channel ID"), " Fresh ");
  await user.type(within(dialog).getByLabelText("Channel key (PSK)"), "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=");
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
  expect(await screen.findByRole("dialog", { name: "Connect gateway" })).toBeTruthy();
});

test("a DRF 400 on create shows the field's message and keeps the dialog open", async () => {
  serve(ME, []);
  server.use(http.post(`${API}/meshes`, () => HttpResponse.json({ psk_b64: ["Not valid base64."] }, { status: 400 })));
  const { router } = renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Channel ID"), "Fresh");
  await user.type(within(dialog).getByLabelText("Channel key (PSK)"), "%%%");
  await user.click(within(dialog).getByRole("button", { name: "Create mesh" }));

  expect(await within(dialog).findByText("Not valid base64.")).toBeTruthy();
  expect(within(dialog).getByText(/The mesh was not created/)).toBeTruthy();
  expect(router.state.location.pathname).toBe("/console/meshes");
});

test("a member cannot turn on gateway discovery with a default PSK, and the form blocks submit", async () => {
  serve(ME, []);
  renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Channel key (PSK)"), "AQ==");
  await user.click(within(dialog).getByRole("checkbox", { name: "Add gateways automatically" }));

  expect(await within(dialog).findByText(/Only operators can enable automatic discovery/)).toBeTruthy();
  expect((within(dialog).getByRole("button", { name: "Create mesh" }) as HTMLButtonElement).disabled).toBe(true);
});

test("a custom PSK leaves gateway discovery available to a member", async () => {
  serve(ME, []);
  renderApp("/console/meshes");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Channel key (PSK)"), "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=");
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
  const sent = record("put", `/meshes/${own.id}`, () => HttpResponse.json(own));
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
  serve(superuserProfile(), [mesh({ owner_id: OTHER.id, channel_id: "Theirs" })]);
  renderApp("/console/meshes");

  expect((await screen.findAllByText("Theirs")).length).toBeGreaterThan(0);
  await userEvent.setup().click(await screen.findByRole("button", { name: "Actions for Theirs" }));
  expect(await screen.findByRole("menuitem", { name: "Edit mesh" })).toBeTruthy();
  expect(screen.getByRole("menuitem", { name: "Delete mesh" })).toBeTruthy();
});

test("an operator stores every device of a mesh from the list, which never loads every device", async () => {
  const everyDevice: Array<string> = [];
  const saved: Array<unknown> = [];
  serve(operatorProfile(), [mesh({ device_count: 2, archived_device_count: 1 })]);
  server.use(
    http.get(`${API}/devices`, ({ request }) => {
      everyDevice.push(request.url);
      return HttpResponse.json([]);
    }),
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      HttpResponse.json([device({ archive_enabled: true }), device({ uuid: uuidOf(2, 2), archive_enabled: false })]),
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

  await expect.poll(() => saved).toEqual([[uuidOf(2, 2), { archive_enabled: true }]]);
  expect(everyDevice).toEqual([]);
});

test("the mesh storage dialog counts from the loaded devices when the list's counts are stale", async () => {
  serve(operatorProfile(), [mesh({ device_count: 2, archived_device_count: 1 })]);
  server.use(
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      HttpResponse.json([device({ archive_enabled: false }), device({ uuid: uuidOf(2, 2), archive_enabled: false })]),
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
  serve(operatorProfile(), [mesh({ device_count: 1, archived_device_count: 0 })]);
  server.use(
    http.get(`${API}/meshes/${meshFixture().id}/devices`, () =>
      failing ? problem(503) : HttpResponse.json([device({ archive_enabled: false })]),
    ),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await chooseRowAction(user, /^S3 storage/);
  expect(await screen.findByText("We couldn't load the devices of this mesh.")).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Store all 1 device" }).disabled).toBe(true);

  failing = false;
  await user.click(screen.getByRole("button", { name: "Try again" }));

  await expect.poll(() => screen.queryByText("We couldn't load the devices of this mesh.")).toBeNull();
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
    http.get(`${API}/readings/meshes/${own.id}/stats`, () => HttpResponse.json(meshStats(own.id))),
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
  freezeDate(NOW);
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own, [
    device({ mesh_id: own.id, name: "Roof sensor", last_seen: NOW }),
    device({
      uuid: uuidOf(2, 3),
      node_id: 103,
      mesh_id: own.id,
      name: "Barn gateway",
      is_gateway: true,
      last_seen: NOW,
    }),
    device({
      uuid: uuidOf(2, 2),
      node_id: 102,
      mesh_id: own.id,
      name: "Hill gateway",
      is_gateway: true,
      last_seen: "2026-01-01T00:00:00Z",
    }),
  ]);
  renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await screen.findByRole("button", { name: "Show devices: Gateways down" });
  // The count of the last 24 hours agrees with the problem above it.
  expect(await screen.findByText("1 of 2 gateways live")).toBeTruthy();
  expect(screen.queryByRole("grid")).toBeNull();

  // Whatever the table was narrowed to before, the row's devices are what it shows.
  await user.click(screen.getByRole("tab", { name: "Devices" }));
  await user.click(await screen.findByRole("tab", { name: /Live ?2/ }));
  await user.click(screen.getByRole("tab", { name: "Overview" }));
  await user.click(await screen.findByRole("button", { name: "Show devices: Gateways down" }));
  const panel = screen.getByRole("tabpanel", { name: "Devices" });
  await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
  const table = within(panel).getByRole("grid");

  await waitFor(() => expect(within(table).queryByText("Roof sensor")).toBeNull());
  await waitFor(() => expect(within(table).queryByText("Barn gateway")).toBeNull());
  expect(within(table).getByText("Hill gateway")).toBeTruthy();

  // The radio state is the tab beside the filters, whose counts follow them.
  expect(await screen.findByRole("tab", { name: /All ?1/, selected: true })).toBeTruthy();
});

test.each([
  { who: "a member", me: ME, told: false },
  { who: "an operator", me: operatorProfile(), told: false },
  { who: "a superuser", me: superuserProfile(), told: true },
  { who: "its owner", me: OTHER, told: true },
])("$who opening a public mesh with problems is told of them: $told", async ({ me, told }) => {
  freezeDate(NOW);
  const theirs = mesh({ owner_id: OTHER.id, is_public: true, protocol_status: "deprecated" });
  serve(me, [theirs]);
  serveDetail(theirs, [
    device({
      mesh_id: theirs.id,
      last_seen: "2026-01-01T00:00:00Z",
      protocol_mismatch: true,
      telemetry_variant_ids: [],
    }),
  ]);
  renderApp(`/console/meshes/${theirs.id}`);

  // The map loads with the devices, which the notices need as well.
  expect(await screen.findByText("Add coordinates to a device to show it on the map.")).toBeTruthy();
  if (told) {
    expect(await screen.findByRole("region", { name: "Needs attention" })).toBeTruthy();
  } else {
    expect(await screen.findByText("Ada")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Needs attention" })).toBeNull();
  }
  expect(Boolean(screen.queryByText("Multiple firmwares detected"))).toBe(told);
  expect(Boolean(screen.queryByText("Protocol deprecated"))).toBe(told);
});

test("devices that don't load are said to have failed once, with no verdict on the mesh", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  server.use(http.get(`${API}/meshes/:id/devices`, () => problem(503)));
  renderApp(`/console/meshes/${own.id}`);

  expect(await screen.findByText("We couldn't load your devices.")).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Needs attention" })).toBeNull();
  expect(screen.queryByText(/Register coordinates/)).toBeNull();

  await userEvent.setup().click(screen.getByRole("tab", { name: "Devices" }));
  expect(
    await within(screen.getByRole("tabpanel", { name: "Devices" })).findByText("We couldn't load your devices."),
  ).toBeTruthy();
  expect(screen.queryByText("Gateways down")).toBeNull();
});

test("the Devices tab counts its devices as the table's filters do", async () => {
  freezeDate(NOW);
  const own = mesh();
  const now = NOW;
  const seen = (id: number, overrides: Partial<DeviceRead>) =>
    device({ uuid: uuidOf(2, id), node_id: 100 + id, mesh_id: own.id, ...overrides });
  serve(ME, [own]);
  serveDetail(own, [
    seen(1, { last_seen: now }),
    seen(2, { last_seen: now, is_gateway: true }),
    seen(3, { last_seen: null, is_gateway: true }),
    seen(4, { last_seen: "2026-01-01T00:00:00Z", is_allowed: false }),
    seen(5, { last_seen: "2026-06-01T00:00:00Z", publish_interval_seconds: 60 }),
  ]);
  renderApp(`/console/meshes/${own.id}?tab=devices`);

  // The overview stays mounted, hidden, with some of the same words.
  const panel = await screen.findByRole("tabpanel", { name: "Devices" });
  const kpi = async (label: string) => (await within(panel).findByRole("group", { name: label })).textContent;
  expect(await kpi("Live")).toMatch(/^Live2.*of 5 devices/);
  // The gateway never heard; the other went silent today. The blocked one is neither live nor silent.
  expect(await kpi("Silent")).toMatch(/^Silent2.*1 for over a day/);
  expect(await kpi("Gateways down")).toMatch(/^Gateways down1.*of 2 gateways/);
  expect(await kpi("Blocked")).toMatch(/^Blocked1.*Their packets are not stored\./);
  expect(screen.getByRole("tab", { name: /Live ?2/ })).toBeTruthy();
  expect(screen.getByRole("tab", { name: /Silent ?2/ })).toBeTruthy();

  await userEvent.setup().click(within(panel).getByRole("button", { name: "Status" }));
  const states = within(panel)
    .getAllByRole("row")
    .flatMap((row) => row.textContent.match(/Silent|Live|Blocked/) ?? []);
  expect(states).toEqual(["Silent", "Silent", "Live", "Live", "Blocked"]);
});

test("a mesh with no devices says so on the overview", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  renderApp(`/console/meshes/${own.id}`);

  expect(await screen.findByText("Register a node or gateway to start receiving data.")).toBeTruthy();
});

test("deleting a mesh from its page sends DELETE and returns to the list", async () => {
  const own = mesh();
  serve(ME, [own]);
  serveDetail(own);
  const sent = record("delete", `/meshes/${own.id}`, () => new HttpResponse(null, { status: 204 }));
  const { router } = renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await chooseRowAction(user, "Delete mesh");
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Delete mesh" }));

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
  expect(sent).toHaveLength(1);
});

/** An instance with terms, whose mesh terms are newer than the ones accepted for `own`. */
function serveNewTerms(me: OwnerRead, own: Mesh) {
  const terms: Terms = {
    version: "mesh-2",
    locale: "en",
    title: "Mesh terms",
    description: "",
    statements: [{ id: "data", text: "I accept the mesh terms." }],
    footnote: "",
  };
  serve(me, [own]);
  serveDetail(own);
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json(terms)),
    http.get(`${API}/meshes/terms`, () => HttpResponse.json(terms)),
  );
}

test("the owner accepts a mesh's new terms from its page, and the notice goes away", async () => {
  const own = mesh();
  serveNewTerms(ME, own);
  const accepted = { ...own, terms_accepted_version: "mesh-2" };
  const sent = record("post", `/meshes/${own.id}/terms-acceptance`, () => {
    serveDetail(accepted);
    return HttpResponse.json(accepted, { status: 201 });
  });
  renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Renew terms" }));
  await user.click(await screen.findByRole("checkbox", { name: "I accept the mesh terms." }));
  await user.click(screen.getByRole("button", { name: "Renew LongFast" }));

  await waitFor(() => expect(screen.queryByRole("button", { name: "Renew terms" })).toBeNull());
  expect(sent).toEqual([{ terms_version: "mesh-2", terms_locale: "en" }]);
});

test("a superuser is told that only the owner can accept a mesh's terms, with no button", async () => {
  const theirs = mesh({ owner_id: OTHER.id });
  serveNewTerms(superuserProfile(), theirs);
  renderApp(`/console/meshes/${theirs.id}`);

  expect(await screen.findByText(/Only its owner can accept the new version\./)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Renew terms" })).toBeNull();
});
