import type { DeviceRead, Mesh, OwnerRead, SinkRead } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh, serveShell, STRANGER_ID } from "./fixtures-data.ts";
import { sink, sinkCredentials } from "./fixtures-sources.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const MINE = mesh({ id: "20000000-0000-4000-8000-000000000001", label: "Rooftop" });
const MINE_NODE = device({ uuid: "30000000-0000-4000-8000-000000000001", mesh_id: MINE.id, name: "Roof node" });
const MINE_NODE_2 = device({
  uuid: "30000000-0000-4000-8000-000000000002",
  node_id: 2,
  mesh_id: MINE.id,
  name: "Roof node 2",
});
const THEIRS = mesh({ id: "20000000-0000-4000-8000-000000000002", label: "Neighbour", owner_id: STRANGER_ID });
const THEIR_NODE = device({
  uuid: "30000000-0000-4000-8000-000000000003",
  node_id: 3,
  mesh_id: THEIRS.id,
  name: "Their node",
});
const SECOND = mesh({ id: "20000000-0000-4000-8000-000000000003", label: "Garden" });
const SECOND_NODE = device({
  uuid: "30000000-0000-4000-8000-000000000004",
  node_id: 4,
  mesh_id: SECOND.id,
  name: "Garden node",
});

function console_(
  owner: OwnerRead,
  sinks: Array<SinkRead>,
  {
    meshes = [MINE, THEIRS, SECOND],
    devices = [MINE_NODE, MINE_NODE_2, THEIR_NODE, SECOND_NODE],
  }: { meshes?: Array<Mesh>; devices?: Array<DeviceRead> } = {},
) {
  const state = { sinks, sinkListings: 0, devicesLoadedFor: [] as Array<string> };
  const devicesOf = (meshId: unknown) => devices.filter((row) => row.mesh_id === meshId);
  serveShell(meshes.map((row) => ({ ...row, device_count: devicesOf(row.id).length })));
  server.use(
    // A self-hosted instance (no terms), so "Create sink" opens the form straight away.
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(owner)),
    http.get(`${API}/sinks`, () => {
      state.sinkListings += 1;
      return HttpResponse.json(state.sinks);
    }),
    http.get(`${API}/meshes/:meshId/devices`, ({ params }) => {
      state.devicesLoadedFor.push(String(params.meshId));
      return HttpResponse.json(devicesOf(params.meshId));
    }),
    http.get(`${API}/devices/:uuid`, ({ params }) =>
      HttpResponse.json(devices.find((row) => row.uuid === params.uuid)),
    ),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
  );
  return state;
}

const operator = () => ownerProfile({ role: "operator" });

async function openCreateDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Create sink" }));
  const dialog = await screen.findByRole("dialog");
  // The mesh list loads after the dialog opens.
  await within(dialog).findByText("Rooftop");
  return { user, dialog };
}

const create = (dialog: HTMLElement) => within(dialog).getByRole("button", { name: "Create sink" });

test("a member is sent back to the meshes instead of the sinks", async () => {
  console_(ownerProfile({ role: "member" }), [sink()]);
  const { router } = renderApp("/console/sinks");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
  expect(screen.queryByText("Partner dashboard")).toBeNull();
});

test("lists each sink with what it sends and where from", async () => {
  console_(operator(), [
    sink({ streams: ["decoded", "alarms"], mesh_ids: [MINE.id], device_ids: [MINE_NODE.uuid, THEIR_NODE.uuid] }),
    sink({ id: "40000000-0000-4000-8000-000000000002", label: "Empty one" }),
  ]);
  renderApp("/console/sinks");

  const row = (await screen.findByText("Partner dashboard")).closest("tr")!;
  expect(within(row).getByText("Decoded, Alarms")).toBeTruthy();
  expect(within(row).getByText("1 mesh, 2 devices")).toBeTruthy();
  expect(within(screen.getByText("Empty one").closest("tr")!).getByText("Nothing yet")).toBeTruthy();
});

test("an instance without a broker says so and offers no way to create sinks", async () => {
  console_(operator(), []);
  server.use(http.get(`${API}/sinks`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })));
  renderApp("/console/sinks");

  expect(await screen.findByText(/This instance doesn't offer sinks/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Create sink" })).toBeNull();
});

test("an operator is only offered the meshes they can edit, and a mesh's devices load once it is opened", async () => {
  const state = console_(operator(), []);
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();
  expect(state.devicesLoadedFor).toEqual([]);

  await user.click(within(dialog).getByRole("button", { name: "2 devices in Rooftop" }));

  expect(within(dialog).getByText("Garden")).toBeTruthy();
  expect(await within(dialog).findByText("Roof node")).toBeTruthy();
  expect(state.devicesLoadedFor).toEqual([MINE.id]);
  expect(within(dialog).queryByText("Neighbour")).toBeNull();
  expect(within(dialog).queryByText("Their node")).toBeNull();
});

test("a mesh counted as empty can still be opened, to see its devices as they are now", async () => {
  console_(operator(), [], { devices: [] });
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.click(within(dialog).getByRole("button", { name: "0 devices in Rooftop" }));

  expect(await within(dialog).findByText("No devices yet")).toBeTruthy();
});

test("a superuser is offered every mesh", async () => {
  console_(ownerProfile({ is_superuser: true }), []);
  renderApp("/console/sinks");
  const { dialog } = await openCreateDialog();

  expect(within(dialog).getByText("Neighbour")).toBeTruthy();
});

test("a sink with no stream ticked is refused and nothing is sent", async () => {
  console_(operator(), []);
  let created = 0;
  server.use(http.post(`${API}/sinks`, () => ((created += 1), HttpResponse.json(sinkCredentials(), { status: 201 }))));
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.click(within(dialog).getByRole("checkbox", { name: /Decoded readings/ }));
  await user.click(create(dialog));

  expect(await within(dialog).findByText("Choose at least one stream.")).toBeTruthy();
  expect(created).toBe(0);
});

test("sends the streams in canonical order and a ticked mesh without its own devices", async () => {
  const state = console_(operator(), []);
  const sent: Array<unknown> = [];
  server.use(
    http.post(`${API}/sinks`, async ({ request }) => {
      sent.push(await request.json());
      state.sinks = [sink({ label: "Partner dashboard" })];
      return HttpResponse.json(sinkCredentials(), { status: 201 });
    }),
  );
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Label"), "  Partner dashboard ");
  // Ticked out of order: alarms before derived.
  await user.click(within(dialog).getByRole("checkbox", { name: /^Alarms/ }));
  await user.click(within(dialog).getByRole("checkbox", { name: /^Derived readings/ }));
  await user.click(within(dialog).getByRole("checkbox", { name: /Rooftop/ }));
  await user.click(within(dialog).getByRole("button", { name: "1 device in Garden" }));
  await user.click(await within(dialog).findByRole("checkbox", { name: /Garden node/ }));
  await user.click(create(dialog));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({
    label: "Partner dashboard",
    streams: ["decoded", "derived", "alarms"],
    mesh_ids: [MINE.id],
    device_ids: [SECOND_NODE.uuid],
    terms_locale: "en",
  });
});

test("a blank label is sent as null", async () => {
  console_(operator(), []);
  const sent: Array<Record<string, unknown>> = [];
  server.use(
    http.post(`${API}/sinks`, async ({ request }) => {
      sent.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json(sinkCredentials(), { status: 201 });
    }),
  );
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.type(within(dialog).getByLabelText("Label"), "   ");
  await user.click(create(dialog));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]?.label).toBeNull();
});

test("editing opens the meshes of the saved devices and drops the ones their whole mesh now covers", async () => {
  const saved = sink({ device_ids: [MINE_NODE.uuid, SECOND_NODE.uuid] });
  console_(operator(), [saved]);
  const sent: Array<Record<string, unknown>> = [];
  server.use(
    http.put(`${API}/sinks/${saved.id}`, async ({ request }) => {
      sent.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json(saved);
    }),
  );
  renderApp("/console/sinks");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Edit sink" }));
  const dialog = await screen.findByRole("dialog");

  const roof = await within(dialog).findByRole("checkbox", { name: "Roof node" });
  expect(roof.getAttribute("aria-checked")).toBe("true");
  // Collapsed again, the pick still counts.
  await user.click(within(dialog).getByRole("button", { name: "1 device in Garden" }));
  await user.click(within(dialog).getByRole("checkbox", { name: /Rooftop/ }));
  await user.click(within(dialog).getByRole("button", { name: "Save sink" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ mesh_ids: [MINE.id], device_ids: [SECOND_NODE.uuid] });
});

test("shows the new credentials once, closes the form and refreshes the list", async () => {
  const state = console_(operator(), []);
  server.use(
    http.post(`${API}/sinks`, () => {
      state.sinks = [sink()];
      return HttpResponse.json(sinkCredentials(), { status: 201 });
    }),
  );
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.click(create(dialog));

  expect(await screen.findByText("Credentials for Partner dashboard")).toBeTruthy();
  expect(screen.getAllByText("s3cret-password", { exact: false }).length).toBeGreaterThan(0);
  expect(screen.queryByText("Create sink", { selector: "h2" })).toBeNull();
  await expect.poll(() => state.sinkListings).toBeGreaterThan(1);
});

test("a broker failure on create is explained, with the API's detail", async () => {
  console_(operator(), []);
  server.use(http.post(`${API}/sinks`, () => HttpResponse.json({ detail: "Broker offline." }, { status: 502 })));
  renderApp("/console/sinks");
  const { user, dialog } = await openCreateDialog();

  await user.click(create(dialog));

  expect(
    await within(dialog).findByText(/The broker could not be set up, so the sink was not created\. Broker offline\./),
  ).toBeTruthy();
});

test("a sink that still sends meshes cannot be deleted, only edited", async () => {
  const attached = sink({ mesh_ids: [MINE.id] });
  console_(operator(), [attached]);
  let deleted = 0;
  server.use(
    http.delete(`${API}/sinks/${attached.id}`, () => ((deleted += 1), new HttpResponse(null, { status: 204 }))),
  );
  renderApp("/console/sinks");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete sink" }));
  const dialog = await screen.findByRole("dialog");

  expect(within(dialog).getByText(/still sends meshes or devices/)).toBeTruthy();
  expect(within(dialog).queryByRole("button", { name: "Delete sink" })).toBeNull();
  await user.click(within(dialog).getByRole("button", { name: "Edit sink" }));
  expect(await screen.findByText("Edit Partner dashboard")).toBeTruthy();
  expect(deleted).toBe(0);
});

test("deletes a sink with nothing attached and refreshes the list", async () => {
  const lone = sink();
  const state = console_(operator(), [lone]);
  server.use(
    http.delete(`${API}/sinks/${lone.id}`, () => {
      state.sinks = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );
  renderApp("/console/sinks");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete sink" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Delete sink" }));

  expect(await screen.findByText(/No sinks yet/)).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a sink attached since the list loaded is refused with a 409 and explained", async () => {
  const lone = sink();
  console_(operator(), [lone]);
  server.use(http.delete(`${API}/sinks/${lone.id}`, () => HttpResponse.json({ detail: "In use." }, { status: 409 })));
  renderApp("/console/sinks");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete sink" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Delete sink" }));

  expect(await within(dialog).findByText(/still sends meshes or devices/)).toBeTruthy();
});
