import type { DeviceRead } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const unavailable = () => HttpResponse.json({ detail: "Unavailable" }, { status: 503 });
const node = (n: number, overrides: Partial<DeviceRead> = {}) =>
  device({ uuid: `20000000-0000-4000-8000-00000000000${n}`, node_id: n, name: `Node ${n}`, ...overrides });
const heard = { last_seen: new Date().toISOString() };

/** The devices list; `answer` gives each `/devices` response. */
function serve(answer: () => Response) {
  serveShell([mesh()]);
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, answer),
  );
}

test("the devices list counts the live and the silent ones, and filters by either", async () => {
  serve(() => HttpResponse.json([node(1, heard), node(2), node(3)]));
  const { router } = renderApp("/console/devices");
  const user = userEvent.setup();

  const silent = await screen.findByRole("tab", { name: /Silent ?2/ });
  expect(screen.getByRole("tab", { name: /All ?3/ })).toBeTruthy();
  await user.click(silent);
  await waitFor(() => expect(screen.queryByText("Node 1")).toBeNull());
  expect(screen.getByText("Node 2")).toBeTruthy();
  await waitFor(() => expect(router.state.location.search).toEqual({ radio: "silent" }));

  await user.click(screen.getByRole("tab", { name: /Live ?1/ }));
  expect(await screen.findByText("Node 1")).toBeTruthy();
  expect(screen.queryByText("Node 2")).toBeNull();
});

test("a filter with no devices says it is the filter, not that there are none", async () => {
  serve(() => HttpResponse.json([node(1, heard)]));
  renderApp("/console/devices?radio=silent");

  expect(await screen.findByRole("tab", { name: /Silent ?0/ })).toBeTruthy();
  expect(await screen.findByText(/No devices match/)).toBeTruthy();
});

test("a list that failed says so and loads on Try again", async () => {
  let down = true;
  serve(() => (down ? unavailable() : HttpResponse.json([node(1)])));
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
  serve(() => (down ? unavailable() : HttpResponse.json([node(1)])));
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
