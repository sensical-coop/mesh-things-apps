import type { Mesh, OwnerProfile, OwnerPublic, Protocol } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const OTHER = ownerProfile({ id: "00000000-0000-4000-8000-000000000002", name: "Ada", email: "ada@example.test" });

function mesh(overrides: Partial<Mesh> = {}): Mesh {
  return {
    id: "10000000-0000-4000-8000-000000000001",
    channel_id: "LongFast",
    psk_b64: "c2VjcmV0LWtleS0xMjM0NTY3ODkwMTIzNDU2Nzg=",
    label: null,
    owner_id: ME.id,
    is_public: false,
    source_id: null,
    terms_accepted_version: "mesh-1",
    terms_expires_at: null,
    paused_at: null,
    discover_gateways: false,
    protocol: "2.8",
    protocol_status: "current",
    protocol_sunset: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const PROTOCOLS: Protocol[] = [
  { version: "2.8", status: "current", sunset: null, source_ref: "v2.8", is_default: true },
  { version: "2.7", status: "sunset", sunset: "2026-01-01", source_ref: "v2.7", is_default: false },
];

/** The routes the meshes page calls; `/terms` answers 404, like a self-hosted instance with no terms. */
function serve(me: OwnerProfile, meshes: Mesh[]) {
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/owners`, () => HttpResponse.json([ME, OTHER].map(({ id, name }): OwnerPublic => ({ id, name, created_at: "2026-01-01T00:00:00Z" })))),
    http.get(`${API}/meshes`, () => HttpResponse.json(meshes)),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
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

test("creating a mesh sends the typed fields and opens the new mesh", async () => {
  serve(ME, []);
  const sent: unknown[] = [];
  const created = mesh({ id: "10000000-0000-4000-8000-0000000000aa", channel_id: "Fresh" });
  server.use(
    http.post(`${API}/meshes`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(created, { status: 201 });
    }),
    http.get(`${API}/meshes/${created.id}`, () => HttpResponse.json(created)),
    http.get(`${API}/meshes/${created.id}/devices`, () => HttpResponse.json([])),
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
  server.use(
    http.post(`${API}/meshes`, () => HttpResponse.json({ psk_b64: ["Not valid base64."] }, { status: 400 })),
  );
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
  const sent: unknown[] = [];
  server.use(
    http.put(`${API}/meshes/${own.id}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(own);
    }),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Edit mesh" }));
  const dialog = await screen.findByRole("dialog");
  const label = within(dialog).getByLabelText("Label");
  await user.clear(label);
  await user.type(label, "Terrace");
  await user.click(within(dialog).getByRole("button", { name: "Save mesh" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ label: "Terrace", channel_id: "LongFast", is_public: false, terms_locale: "en" });
});

test("someone else's public mesh is listed with no edit or delete", async () => {
  serve(ME, [mesh({ owner_id: OTHER.id, is_public: true, source_id: undefined, psk_b64: undefined, channel_id: "Shared" })]);
  renderApp("/console/meshes");

  expect((await screen.findAllByText("Shared")).length).toBeGreaterThan(0);
  expect(await screen.findByText("Ada")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Edit mesh" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete mesh" })).toBeNull();
});

test("a superuser can edit a mesh owned by someone else", async () => {
  serve(ownerProfile({ is_superuser: true }), [mesh({ owner_id: OTHER.id, channel_id: "Theirs" })]);
  renderApp("/console/meshes");

  expect((await screen.findAllByText("Theirs")).length).toBeGreaterThan(0);
  expect(await screen.findByRole("button", { name: "Edit mesh" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Delete mesh" })).toBeTruthy();
});

test("the PSK stays hidden on the mesh page until Show is pressed", async () => {
  const own = mesh();
  serve(ME, [own]);
  server.use(
    http.get(`${API}/meshes/${own.id}`, () => HttpResponse.json(own)),
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json([])),
  );
  renderApp(`/console/meshes/${own.id}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Show" }));

  expect(await screen.findByText(own.psk_b64!)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Hide" })).toBeTruthy();
});

test("the PSK is not in the page before Show is pressed", async () => {
  const own = mesh();
  serve(ME, [own]);
  server.use(
    http.get(`${API}/meshes/${own.id}`, () => HttpResponse.json(own)),
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json([])),
  );
  renderApp(`/console/meshes/${own.id}`);

  await screen.findByRole("button", { name: "Show" });
  expect(screen.queryByText(own.psk_b64!)).toBeNull();
});
