import type { Alarm, DeviceRead, MeshDetector } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh, meshDetector, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, record, server } from "./server.ts";

const ME = ownerProfile();
const OWN = mesh({ owner_id: ME.id });
const ROOF = device({ uuid: uuidOf(2, 1), mesh_id: OWN.id, name: "Roof sensor" });

const alarm = (overrides: Partial<Alarm> = {}): Alarm => ({
  time: "2026-05-30T10:00:00Z",
  node_id: ROOF.node_id,
  device_uuid: ROOF.uuid,
  channel: "environment.temperature",
  detector: "range",
  value: 61.5,
  message: "Out of range",
  source: "stream",
  repeat: false,
  ...overrides,
});

/** Serves one mesh, and returns the searches its events were asked with. */
function serveAlarms({
  devices = [ROOF],
  watched = [],
  answer = () => ({ alarms: [alarm()], next_before: null }),
}: {
  devices?: Array<DeviceRead>;
  watched?: Array<MeshDetector>;
  answer?: (search: URLSearchParams) => { alarms: Array<Alarm>; next_before: string | null };
} = {}) {
  const asked: Array<Record<string, string>> = [];
  serveConsole({ me: ME, meshes: [OWN] });
  server.use(
    http.get(`${API}/meshes/${OWN.id}/devices`, () => HttpResponse.json(devices)),
    http.get(`${API}/meshes/${OWN.id}/detectors`, () => HttpResponse.json(watched)),
    http.get(`${API}/devices/:uuid/measurements`, () => HttpResponse.json(watched)),
    http.get(`${API}/devices/:uuid/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/devices/${ROOF.uuid}`, () => HttpResponse.json(ROOF)),
    http.get(`${API}/detectors`, () =>
      HttpResponse.json([
        { name: "range", scope: "measurement", requires: [], description: "Outside its limits." },
        { name: "absence", scope: "device", requires: [], description: "Silent." },
      ]),
    ),
    http.get(`${API}/readings/meshes/${OWN.id}/alarms/daily`, () =>
      HttpResponse.json({
        mesh_id: OWN.id,
        generated_at: "2026-06-01T12:00:00Z",
        listed_since: "2026-05-03",
        days: [
          { date: "2026-04-20", alarms: 7 },
          { date: "2026-05-30", alarms: 1 },
        ],
      }),
    ),
    http.get(`${API}/readings/meshes/${OWN.id}/alarms`, ({ request }) => {
      const search = new URL(request.url).searchParams;
      asked.push(Object.fromEntries(search));
      return HttpResponse.json({ mesh_id: OWN.id, node_id: null, start: "", stop: "", ...answer(search) });
    }),
  );
  return asked;
}

test("the alarms of a mesh are listed by device and channel, a node without registration by its id", async () => {
  serveAlarms({
    watched: [meshDetector(ROOF.uuid, "environment.temperature", ["range"])],
    answer: () => ({
      alarms: [
        alarm(),
        alarm({ device_uuid: null, node_id: 2_712_847_316, channel: null, detector: "absence", value: 900 }),
      ],
      next_before: null,
    }),
  });
  renderApp("/console/alarms");

  const row = await screen.findByRole("row", { name: /Roof sensor/ });
  expect(within(row).getByText("Temperature")).toBeTruthy();
  expect(within(row).getByText("Read 61.5 °C")).toBeTruthy();
  const unregistered = screen.getByRole("row", { name: /!a1b2c3d4/ });
  expect(within(unregistered).getByText("Whole device")).toBeTruthy();
  expect(within(unregistered).getByText(/^Silent for/)).toBeTruthy();
});

test("the days picked on the calendar are the ones listed, and none is asked for once only its count is kept", async () => {
  const asked = serveAlarms();
  const user = userEvent.setup();
  renderApp("/console/alarms");
  const calendar = await screen.findByRole("grid", { name: "Alarms per day" });
  await screen.findByRole("row", { name: /Roof sensor/ });

  await user.click(within(calendar).getByRole("gridcell", { name: /May 30, 2026: 1 alarm$/ }));
  await waitFor(() =>
    expect(asked.at(-1)).toMatchObject({ start: "2026-05-30T00:00:00Z", stop: "2026-05-31T00:00:00Z" }),
  );
  await user.click(within(calendar).getByRole("gridcell", { name: /May 28, 2026: No alarms$/ }));
  await waitFor(() =>
    expect(asked.at(-1)).toMatchObject({ start: "2026-05-28T00:00:00Z", stop: "2026-05-31T00:00:00Z" }),
  );

  const before = asked.length;
  await user.click(within(calendar).getByRole("gridcell", { name: /Apr 20, 2026: 7 alarms$/ }));
  expect(await screen.findByText(/Of older days only the count remains/)).toBeTruthy();
  expect(asked).toHaveLength(before);

  await user.click(screen.getByRole("button", { name: "Show last 30 days" }));
  expect(await screen.findByRole("row", { name: /Roof sensor/ })).toBeTruthy();
});

test("the calendar is one Tab stop, walked with the arrow keys", async () => {
  serveAlarms();
  const user = userEvent.setup();
  renderApp("/console/alarms");
  const calendar = await screen.findByRole("grid", { name: "Alarms per day" });

  const stops = within(calendar)
    .getAllByRole("gridcell")
    .filter((cell) => cell.tabIndex === 0);
  expect(stops.map((cell) => cell.getAttribute("aria-label"))).toEqual(["Mon, Jun 1, 2026: No alarms"]);
  stops[0]!.focus();
  await user.keyboard("{ArrowLeft}{ArrowUp}{ArrowRight}");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Sun, May 31, 2026: No alarms");
  await user.keyboard("{Enter}");
  expect(document.activeElement?.getAttribute("aria-selected")).toBe("true");
  await user.keyboard("{Escape}");
  expect(document.activeElement?.getAttribute("aria-selected")).toBe("false");
});

test("older alarms load from where the last page ended", async () => {
  const asked = serveAlarms({
    answer: (search) =>
      search.has("before")
        ? { alarms: [alarm({ channel: "environment.humidity" })], next_before: null }
        : { alarms: [alarm()], next_before: "2026-05-30T10:00:00Z" },
  });
  renderApp("/console/alarms");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Load older" }));

  expect(await screen.findByRole("row", { name: /Humidity/ })).toBeTruthy();
  expect(asked.at(-1)?.before).toBe("2026-05-30T10:00:00Z");
  expect(screen.queryByRole("button", { name: "Load older" })).toBeNull();
});

test("the configured tab lists the channels watched and the devices watched for silence", async () => {
  serveAlarms({
    devices: [ROOF, device({ uuid: uuidOf(2, 2), node_id: 102, name: "Cellar", absence_detection_enabled: true })],
    watched: [{ ...meshDetector(ROOF.uuid, "environment.temperature", ["range"]), valid_min: -10, valid_max: 60 }],
  });
  renderApp("/console/alarms?tab=configured");

  const roof = await screen.findByRole("row", { name: /Roof sensor/ });
  expect(within(roof).getByText("-10 – 60 °C")).toBeTruthy();
  expect(within(roof).getByRole("button", { name: "Edit alarms: Roof sensor, Temperature" })).toBeTruthy();
  const cellar = screen.getByRole("row", { name: /Cellar/ });
  expect(within(cellar).getByText("Whole device")).toBeTruthy();
  expect(within(cellar).getByText("Absence")).toBeTruthy();
});

test("a new alarm on a channel turns its detector on", async () => {
  const channel = meshDetector(ROOF.uuid, "environment.temperature", []);
  serveAlarms({ watched: [channel] });
  const saved = record("put", `/devices/${ROOF.uuid}/measurements/${channel.id}`, () => HttpResponse.json(channel));
  const user = userEvent.setup();
  renderApp("/console/alarms");
  await screen.findByRole("row", { name: /Roof sensor/ });
  await user.click(screen.getByRole("button", { name: "New alarm" }));

  // The mesh's only device comes chosen.
  const dialog = await screen.findByRole("dialog", { name: "New alarm" });
  const watch = within(dialog).getByRole("combobox", { name: "What to watch" });
  await waitFor(() => expect(watch.hasAttribute("disabled")).toBe(false));
  await user.click(watch);
  await user.click(await screen.findByRole("option", { name: "Temperature" }));
  await user.click(await within(dialog).findByRole("checkbox", { name: /Range/ }));
  await user.type(within(dialog).getByRole("textbox", { name: "Min" }), "0");
  await user.type(within(dialog).getByRole("textbox", { name: "Max" }), "40");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));

  await waitFor(() => expect(saved).toEqual([{ enabled_detectors: ["range"], valid_min: 0, valid_max: 40 }]));
});

test("a new alarm on a whole device asks how often it publishes, without which it would never go off", async () => {
  serveAlarms();
  const saved = record("put", `/devices/${ROOF.uuid}`, () => HttpResponse.json(ROOF));
  const user = userEvent.setup();
  renderApp("/console/alarms");
  await screen.findByRole("row", { name: /Roof sensor/ });
  await user.click(screen.getByRole("button", { name: "New alarm" }));

  const dialog = await screen.findByRole("dialog", { name: "New alarm" });
  const watch = within(dialog).getByRole("combobox", { name: "What to watch" });
  await waitFor(() => expect(watch.hasAttribute("disabled")).toBe(false));
  await user.click(watch);
  await user.click(await screen.findByRole("option", { name: "The whole device, for silence" }));
  await user.click(await within(dialog).findByRole("button", { name: "Save alarms" }));
  expect(await within(dialog).findByText(/Say how often this device publishes/)).toBeTruthy();
  expect(saved).toEqual([]);

  await user.type(within(dialog).getByRole("textbox", { name: "Publish interval (s)" }), "300");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));
  await waitFor(() => expect(saved).toEqual([{ absence_detection_enabled: true, publish_interval_seconds: 300 }]));
});
