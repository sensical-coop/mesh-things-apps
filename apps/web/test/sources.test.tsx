import type { OwnerProfile, SourceRead } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh } from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

/** An operator's console: the API answers who they are, the sources and the meshes. */
function console_(owner: OwnerProfile, sources: Array<SourceRead>, meshes = [mesh()]) {
  const state = { sources, sourceListings: 0 };
  server.use(
    // A self-hosted instance (no terms), so "Add source" opens the form straight away.
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(owner)),
    http.get(`${API}/sources`, () => {
      state.sourceListings += 1;
      return HttpResponse.json(state.sources);
    }),
    http.get(`${API}/meshes`, ({ request }) => {
      const sourceId = new URL(request.url).searchParams.get("source_id");
      return HttpResponse.json(sourceId ? meshes.filter((m) => m.source_id === sourceId) : meshes);
    }),
    http.get(`${API}/devices`, () => HttpResponse.json([device()])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
  );
  return state;
}

const operator = () => ownerProfile({ role: "operator" });

async function openAddDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Add source" }));
  await screen.findByRole("dialog");
  return user;
}

async function fill(user: ReturnType<typeof userEvent.setup>, server: string, topic: string) {
  await user.type(screen.getByLabelText("Server"), server);
  await user.type(screen.getByLabelText("Topic filter"), topic);
}

const submit = () => screen.getByRole("button", { name: "Add source", description: undefined, hidden: false });

test("a member is sent back to the meshes instead of the sources", async () => {
  console_(ownerProfile({ role: "member" }), [source()]);
  const { router } = renderApp("/console/sources");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
  expect(screen.queryByText("Valencia bridge")).toBeNull();
});

test.each<"operator" | "superuser">(["operator", "superuser"])(
  "a %s sees their sources with the meshes attached to each",
  async (role) => {
    console_(
      ownerProfile(role === "superuser" ? { is_superuser: true } : { role }),
      [source(), source({ id: "10000000-0000-4000-8000-000000000002", label: "Idle", topic: "msh/US/#" })],
      [
        mesh({ source_id: "10000000-0000-4000-8000-000000000001" }),
        mesh({ id: "20000000-0000-4000-8000-000000000002", source_id: "10000000-0000-4000-8000-000000000001" }),
      ],
    );
    renderApp("/console/sources");

    const row = (await screen.findByText("Valencia bridge")).closest("tr")!;
    expect(within(row).getByText("mqtt.example.org:1883")).toBeTruthy();
    expect(within(row).getByText("2")).toBeTruthy();
    expect(within(screen.getByText("Idle").closest("tr")!).getByText("0")).toBeTruthy();
  },
);

test("an operator with no sources is invited to add one", async () => {
  console_(operator(), []);
  renderApp("/console/sources");

  expect(await screen.findByText(/No sources yet/)).toBeTruthy();
});

test("refuses a server without a port or a $SYS topic and sends nothing", async () => {
  console_(operator(), []);
  let created = 0;
  server.use(http.post(`${API}/sources`, () => ((created += 1), HttpResponse.json(source(), { status: 201 }))));
  renderApp("/console/sources");
  const user = await openAddDialog();

  await fill(user, "mqtt.example.org", "$SYS/#");
  await user.click(submit());

  expect(await screen.findByText("Must be host:port.")).toBeTruthy();
  expect(screen.getByText(/Must be a plain topic filter/)).toBeTruthy();
  expect(created).toBe(0);
});

test("refuses an out-of-range port", async () => {
  console_(operator(), []);
  renderApp("/console/sources");
  const user = await openAddDialog();

  await fill(user, "mqtt.example.org:70000", "msh/#");
  await user.click(submit());

  expect(await screen.findByText("Must be host:port.")).toBeTruthy();
});

test("adds a source with the trimmed server and topic, closes, and shows the refreshed list", async () => {
  const state = console_(operator(), []);
  const sent: Array<unknown> = [];
  const created = source({
    id: "10000000-0000-4000-8000-000000000009",
    label: "Madrid",
    server: "mqtt.madrid.test:8883",
    topic: "msh/ES/#",
  });
  server.use(
    http.post(`${API}/sources`, async ({ request }) => {
      sent.push(await request.json());
      state.sources = [created];
      return HttpResponse.json(created, { status: 201 });
    }),
  );
  renderApp("/console/sources");
  const user = await openAddDialog();

  await user.type(screen.getByLabelText("Label"), "  Madrid ");
  await fill(user, "  mqtt.madrid.test:8883  ", "  msh/ES/#  ");
  await user.click(submit());

  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(sent).toEqual([
    {
      label: "Madrid",
      server: "mqtt.madrid.test:8883",
      ssl: true,
      username: null,
      password: null,
      topic: "msh/ES/#",
      qos: 1,
      terms_locale: "en",
    },
  ]);
  expect(await screen.findByText(/Madrid was added/)).toBeTruthy();
  expect(await screen.findByText("mqtt.madrid.test:8883")).toBeTruthy();
  expect(state.sourceListings).toBeGreaterThan(1);
});

test("shows the API's field error and keeps the dialog open", async () => {
  console_(operator(), []);
  server.use(
    http.post(`${API}/sources`, () =>
      HttpResponse.json({ server: ["This broker is already bridged."] }, { status: 400 }),
    ),
  );
  renderApp("/console/sources");
  const user = await openAddDialog();

  await fill(user, "mqtt.example.org:1883", "msh/#");
  await user.click(submit());

  expect(await screen.findByText("This broker is already bridged.")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("explains a 403 on create", async () => {
  console_(operator(), []);
  server.use(http.post(`${API}/sources`, () => HttpResponse.json({ detail: "No." }, { status: 403 })));
  renderApp("/console/sources");
  const user = await openAddDialog();

  await fill(user, "mqtt.example.org:1883", "msh/#");
  await user.click(submit());

  expect(await screen.findByText("Only operators can add sources.")).toBeTruthy();
});

test("a source used by meshes cannot be deleted: the meshes are listed and nothing is sent", async () => {
  const used = source();
  console_(operator(), [used], [mesh({ source_id: used.id, label: "Rooftop" })]);
  let deleted = 0;
  server.use(http.delete(`${API}/sources/${used.id}`, () => ((deleted += 1), new HttpResponse(null, { status: 204 }))));
  renderApp("/console/sources");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete source" }));
  const dialog = await screen.findByRole("dialog");

  expect(await within(dialog).findByText("Rooftop")).toBeTruthy();
  const confirm = within(dialog).getByRole("button", { name: "Delete source" }) as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  await user.click(confirm);
  expect(deleted).toBe(0);
});

test("deletes an unused source and refreshes the list", async () => {
  const unused = source();
  const state = console_(operator(), [unused]);
  server.use(
    http.delete(`${API}/sources/${unused.id}`, () => {
      state.sources = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );
  renderApp("/console/sources");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete source" }));
  const dialog = await screen.findByRole("dialog");
  const confirm = within(dialog).getByRole("button", { name: "Delete source" }) as HTMLButtonElement;
  await expect.poll(() => confirm.disabled).toBe(false);
  await user.click(confirm);

  expect(await screen.findByText(/No sources yet/)).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});
