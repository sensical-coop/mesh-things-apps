import type { DeviceRead, Mesh } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, devicesPage, mesh, OTHER_MESH_ID, serveShell, STRANGER_ID } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const unavailable = () => HttpResponse.json({ detail: "Unavailable" }, { status: 503 });
const node = (n: number, overrides: Partial<DeviceRead> = {}) =>
  device({
    uuid: `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    node_id: n,
    name: `Node ${n}`,
    ...overrides,
  });
const nodes = (count: number) => Array.from({ length: count }, (_, i) => node(i + 1));

/** The devices list; `answer` gives each `/devices` response. */
function serve(answer: (request: Request) => Response | Promise<Response>, meshes = [mesh()]) {
  serveShell(meshes);
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, ({ request }) => answer(request)),
  );
}

/** Serves `devices` by pages, keeping the query of each request. */
function servePages(devices: () => Array<DeviceRead>, meshes?: Array<Mesh>) {
  const asked: Array<Record<string, string>> = [];
  serve((request) => {
    asked.push(Object.fromEntries(new URL(request.url).searchParams));
    return devicesPage(devices(), request);
  }, meshes);
  return asked;
}

test("the devices list asks for each page and sort, and a sort goes back to the first page", async () => {
  const asked = servePages(() => nodes(60));
  renderApp("/console/devices");
  const user = userEvent.setup();

  expect(await screen.findByText("Node 25")).toBeTruthy();
  expect(screen.queryByText("Node 26")).toBeNull();
  expect(screen.getByText("1 – 25 of 60")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "3" }));
  expect(await screen.findByText("Node 60")).toBeTruthy();
  expect(screen.getByText("51 – 60 of 60")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Last seen" }));
  expect(await screen.findByText("Node 1")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Last seen" }));
  await waitFor(() => expect(asked).toHaveLength(4));
  expect(asked).toEqual([
    { limit: "25", offset: "0" },
    { limit: "25", offset: "50" },
    { limit: "25", offset: "0", ordering: "last_seen" },
    { limit: "25", offset: "0", ordering: "-last_seen" },
  ]);
});

test("the previous page stays, marked as busy, until the next one arrives", async () => {
  let release = () => {};
  serve(async (request) => {
    if (request.url.includes("offset=25")) {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    }
    return devicesPage(nodes(30), request);
  });
  renderApp("/console/devices");
  const user = userEvent.setup();
  expect(await screen.findByText("Node 1")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Next page" }));

  const grid = screen.getByRole("grid");
  await waitFor(() => expect(grid.getAttribute("aria-busy")).toBe("true"));
  expect(screen.getByText("Node 1")).toBeTruthy();
  release();
  expect(await screen.findByText("Node 30")).toBeTruthy();
  expect(grid.getAttribute("aria-busy")).toBe("false");
});

test("when the page left open is gone, the list shows the one that is last now", async () => {
  let count = 60;
  const asked = servePages(() => nodes(count));
  const { client } = renderApp("/console/devices");
  await userEvent.setup().click(await screen.findByRole("button", { name: "3" }));
  expect(await screen.findByText("Node 60")).toBeTruthy();

  count = 30;
  await client.refetchQueries({ type: "active" });
  expect(await screen.findByText("Node 30")).toBeTruthy();
  expect(screen.getByText("26 – 30 of 30")).toBeTruthy();
  expect(asked.at(-1)?.offset).toBe("25");
});

test("filters go to the API, and one its field doesn't offer is dropped", async () => {
  const asked = servePages(() => []);
  renderApp("/console/devices?is_gateway=is_not:true&label=starts_with:x");

  expect(await screen.findByText(/No devices match/)).toBeTruthy();
  expect(asked).toEqual([{ limit: "25", offset: "0", is_gateway: "false" }]);
  expect(screen.queryByText(/starts/)).toBeNull();
});

test("negating a filter that has no opposite leaves it as it was", async () => {
  const asked = servePages(() => nodes(1));
  renderApp("/console/devices?label=contains:roof");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Label filter options" }));
  await user.click(await screen.findByRole("menuitem", { name: "Negate" }));

  expect(screen.queryByText("not contains")).toBeNull();
  expect(screen.getByText("contains")).toBeTruthy();
  expect(asked.at(-1)?.search).toBe("roof");
});

test("a page of someone else's devices keeps the columns of the others", async () => {
  const stranger = mesh({ id: OTHER_MESH_ID, owner_id: STRANGER_ID, is_public: true });
  servePages(() => [node(1, { mesh_id: OTHER_MESH_ID })], [mesh(), stranger]);
  renderApp("/console/devices");

  expect(await screen.findByText("Node 1")).toBeTruthy();
  for (const name of ["Owner", "Access"]) {
    expect(await screen.findByRole("columnheader", { name })).toBeTruthy();
  }
  expect(screen.getByRole("checkbox", { name: "Select Node 1" }).getAttribute("aria-disabled")).toBe("true");
});

test("a list that failed says so and loads on Try again", async () => {
  let down = true;
  serve((request) => (down ? unavailable() : devicesPage([node(1)], request)));
  renderApp("/console/devices");

  expect((await screen.findByRole("alert")).textContent).toBe("Devices didn't load.");
  expect(screen.queryByRole("grid")).toBeNull();
  down = false;
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("Node 1")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a refresh that fails keeps the rows on screen", async () => {
  let down = false;
  serve((request) => (down ? unavailable() : devicesPage([node(1)], request)));
  const { client } = renderApp("/console/devices");
  expect(await screen.findByText("Node 1")).toBeTruthy();

  down = true;
  await client.refetchQueries({ type: "active" });

  expect((await screen.findByRole("alert")).textContent).toBe("Couldn't refresh. This is the last data received.");
  expect(screen.getByText("Node 1")).toBeTruthy();
});

test("from the keyboard, arrows walk past a row's menu and Enter opens it", async () => {
  serveShell([mesh({ label: "Garden" }), mesh({ id: "10000000-0000-4000-8000-000000000002", label: "Rooftop" })]);
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/protocols`, () => HttpResponse.json([])),
  );
  renderApp("/console/meshes");
  const user = userEvent.setup();
  const grid = await screen.findByRole("grid");
  const first = await within(grid).findByRole("button", { name: "Actions for Garden" });
  first.focus();

  await user.keyboard("{ArrowDown}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(within(grid).getByRole("button", { name: "Actions for Rooftop" }));

  await user.keyboard("{Enter}");
  expect(await screen.findByRole("menuitem", { name: "Edit mesh" })).toBeTruthy();
});
