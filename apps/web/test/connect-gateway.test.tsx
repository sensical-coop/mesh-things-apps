import type { DeviceRead, GatewayBroker, Mesh } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh as meshFixture, meshStats, serveConsole } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, problem, record, server } from "./server.ts";

const ME = ownerProfile();
const OWN = meshFixture({ channel_id: "Garden", source_id: null, discover_gateways: true });
const BROKER: GatewayBroker = {
  host: "mqtt.example.test",
  port: 8883,
  tls: true,
  username: "mesh-garden",
  password: "first-password",
};

/** Serves a mesh's page, where `broker` is the login its gateways have, if any. */
function serve({
  own = OWN,
  devices = [],
  broker = null,
}: { own?: Mesh; devices?: Array<DeviceRead>; broker?: GatewayBroker | null } = {}) {
  let current = broker;
  serveConsole({ me: ME, meshes: [own], selfHosted: true });
  server.use(
    http.get(`${API}/meshes/${own.id}`, () => HttpResponse.json(own)),
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json(devices)),
    http.get(`${API}/readings/meshes/${own.id}/stats`, () => HttpResponse.json(meshStats(own.id))),
    http.get(`${API}/meshes/${own.id}/gateway-broker`, () =>
      current ? HttpResponse.json(current) : problem(404, "This mesh has no broker login"),
    ),
  );
  return (next: GatewayBroker) => {
    current = next;
  };
}

async function openDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Connect a gateway" }));
  return { user, dialog: within(await screen.findByRole("dialog", { name: "Connect a gateway" })) };
}

test("a mesh without credentials gets them, with the password hidden until asked for", async () => {
  const change = serve();
  const sent = record("post", `/meshes/${OWN.id}/gateway-broker`, () => {
    change(BROKER);
    return HttpResponse.json(BROKER, { status: 201 });
  });
  renderApp(`/console/meshes/${OWN.id}`);
  const { user, dialog } = await openDialog();

  await user.click(await dialog.findByRole("button", { name: "Create credentials" }));

  expect(await dialog.findByText("mqtt.example.test:8883")).toBeTruthy();
  expect(dialog.getByText("mesh-garden")).toBeTruthy();
  expect(sent).toHaveLength(1);
  expect(dialog.queryByText("first-password")).toBeNull();
  await user.click(dialog.getByRole("button", { name: "Show Password" }));
  expect(dialog.getByText("first-password")).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: "Copy Password" }));
  expect(await navigator.clipboard.readText()).toBe("first-password");
});

test("replacing the password asks first, and shows the new one", async () => {
  const change = serve({ devices: [device({ is_gateway: true })], broker: BROKER });
  const sent = record("post", `/meshes/${OWN.id}/gateway-broker`, () => {
    const replaced = { ...BROKER, password: "second-password" };
    change(replaced);
    return HttpResponse.json(replaced, { status: 201 });
  });
  renderApp(`/console/meshes/${OWN.id}`);
  const { user, dialog } = await openDialog();

  await user.click(await dialog.findByRole("button", { name: "Show Password" }));
  await user.click(dialog.getByRole("button", { name: "Replace password" }));
  const confirm = within(await screen.findByRole("dialog", { name: "Replace password" }));
  expect(sent).toHaveLength(0);
  await user.click(confirm.getByRole("button", { name: "Replace password" }));

  expect(await dialog.findByText("second-password")).toBeTruthy();
  expect(sent).toHaveLength(1);
});

test("an instance that gives no credentials to each mesh shows the ones every gateway shares", async () => {
  serve();
  record("post", `/meshes/${OWN.id}/gateway-broker`, () => problem(404, "This instance has no broker for gateways"));
  server.use(
    http.get(`${API}/owners/me/gateway-broker`, () => HttpResponse.json({ ...BROKER, username: "every-gateway" })),
  );
  renderApp(`/console/meshes/${OWN.id}`);
  const { user, dialog } = await openDialog();

  await user.click(await dialog.findByRole("button", { name: "Create credentials" }));

  expect(await dialog.findByText("every-gateway")).toBeTruthy();
  expect(dialog.queryByRole("button", { name: "Replace password" })).toBeNull();
});

test("a mesh whose traffic comes from a source offers no connection to our broker", async () => {
  serve({ own: meshFixture({ source_id: "00000000-0000-4000-8000-000000000009" }) });
  renderApp(`/console/meshes/${OWN.id}?connect=true`);

  expect(await screen.findByText("Add a gateway to start receiving data.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Connect a gateway" })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("the last step adds the gateway by hand only when the mesh doesn't discover them", async () => {
  const last = "Data from the gateway will be discovered automatically.";
  serve({ broker: BROKER, devices: [device({ is_gateway: true })] });
  const { unmount } = renderApp(`/console/meshes/${OWN.id}`);
  const discovering = await openDialog();
  expect(discovering.dialog.getByText(last)).toBeTruthy();
  expect(discovering.dialog.queryByRole("button", { name: "Add gateway manually" })).toBeNull();
  unmount();

  serve({ own: { ...OWN, discover_gateways: false }, broker: BROKER, devices: [device({ is_gateway: true })] });
  renderApp(`/console/meshes/${OWN.id}`);
  const { user, dialog } = await openDialog();
  expect(dialog.queryByText(last)).toBeNull();
  await user.click(dialog.getByRole("button", { name: "Add gateway manually" }));
  expect(await screen.findByRole("dialog", { name: "Add gateway manually" })).toBeTruthy();
});
