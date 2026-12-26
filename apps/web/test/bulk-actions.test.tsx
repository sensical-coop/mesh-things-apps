import type { DeviceRead } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, devicesPage, mesh, STRANGER_ID } from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const uuid = (n: number) => `20000000-0000-4000-8000-00000000000${n}`;
const fleet = (count: number): Array<DeviceRead> =>
  Array.from({ length: count }, (_, i) => device({ uuid: uuid(i + 1), node_id: i + 1, name: `Node ${i + 1}` }));

/** The console over `devices`; `answer` decides each update, which are collected as they arrive. */
function serve(devices: Array<DeviceRead>, answer: (id: string) => Response | null = () => null, ownMesh = mesh()) {
  const updates: Array<{ id: string; body: unknown }> = [];
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/meshes`, () => HttpResponse.json([ownMesh])),
    http.get(`${API}/devices`, ({ request }) => devicesPage(devices, request)),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.put(`${API}/devices/:id`, async ({ params, request }) => {
      const id = String(params.id);
      updates.push({ id, body: await request.json() });
      return answer(id) ?? HttpResponse.json(device({ uuid: id }));
    }),
  );
  return updates;
}

async function blockAll() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: "Select all rows on this page" }));
  await user.click(screen.getByRole("button", { name: "Block" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Block" }));
  return { user, dialog };
}

test("blocks the selected devices that aren't blocked yet, sending nothing but that", async () => {
  const devices = fleet(3);
  devices[2] = { ...devices[2]!, is_allowed: false };
  const updates = serve(devices);
  renderApp("/console/devices");
  await blockAll();

  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(updates.map(({ id }) => id).sort()).toEqual([uuid(1), uuid(2)]);
  expect(updates[0]?.body).toEqual({ is_allowed: false });
  expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
});

test("names what failed, keeps it selected, and doesn't retry a conflict", async () => {
  let down = true;
  const updates = serve(fleet(3), (id) => {
    if (id === uuid(1)) {
      return HttpResponse.json({ detail: "Another registration is allowed." }, { status: 409 });
    }
    return id === uuid(2) && down ? HttpResponse.json({ detail: "Broker down." }, { status: 503 }) : null;
  });
  renderApp("/console/devices");
  const { user, dialog } = await blockAll();

  expect(await within(dialog).findByText("Node 1: Another registration is allowed.")).toBeTruthy();
  expect(within(dialog).getByText("Node 2: Broker down.")).toBeTruthy();
  expect(screen.getAllByText("2 selected").length).toBeGreaterThan(0);

  down = false;
  updates.length = 0;
  await user.click(within(dialog).getByRole("button", { name: "Try again" }));
  await expect.poll(() => within(dialog).queryByText(/Node 2/)).toBeNull();
  expect(updates.map(({ id }) => id)).toEqual([uuid(2)]);
  expect(within(dialog).queryByRole("button", { name: "Try again" })).toBeNull();
});

test("stops at the API's rate limit and says to wait", async () => {
  const updates = serve(fleet(4), () => HttpResponse.json({ detail: "Request was throttled." }, { status: 429 }));
  renderApp("/console/devices");
  const { dialog } = await blockAll();

  expect(await within(dialog).findByText(/Wait a minute/)).toBeTruthy();
  expect(within(dialog).getByText("4 were not changed:")).toBeTruthy();
  expect(updates).toHaveLength(1);
});

test("warns when a gateway is among them", async () => {
  serve([...fleet(1), device({ uuid: uuid(9), node_id: 9, name: "Hill", is_gateway: true })]);
  renderApp("/console/devices");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: "Select Hill" }));
  await user.click(screen.getByRole("button", { name: "Block" }));
  expect(await screen.findByText(/traffic it relays for other devices/)).toBeTruthy();
});

test("someone else's devices can't be selected", async () => {
  serve(fleet(1), undefined, mesh({ owner_id: STRANGER_ID, is_public: true }));
  renderApp("/console/devices");
  expect(await screen.findByText("Node 1")).toBeTruthy();
  expect(screen.queryByRole("checkbox")).toBeNull();
});

test("restarts the selected sources; a paused one has nothing to restart", async () => {
  const restarted: Array<string> = [];
  serve([]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile({ role: "operator" }))),
    http.get(`${API}/sources`, () =>
      HttpResponse.json([source(), source({ id: uuid(5), label: "Old", paused_at: "2026-01-01T00:00:00Z" })]),
    ),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.post(`${API}/sources/:id/restart`, ({ params }) => {
      restarted.push(String(params.id));
      return HttpResponse.json(source());
    }),
  );
  renderApp("/console/sources");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: "Select all rows on this page" }));
  await user.click(screen.getByRole("button", { name: "Restart" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Restart" }));

  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(restarted).toEqual([source().id]);
});
