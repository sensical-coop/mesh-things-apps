import type { Alarm, AlarmRule, DeviceRead } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { alarmRule, device, measurement, mesh, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, problem, record, server } from "./server.ts";

const ME = ownerProfile();
const OWN = mesh({ owner_id: ME.id });
const ROOF = device({ uuid: uuidOf(2, 1), mesh_id: OWN.id, name: "Roof sensor" });

const TEMPERATURE = "environment.temperature";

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
  rule_id: null,
  severity: null,
  ...overrides,
});

/** Serves one mesh, and returns the searches its events were asked with. */
function serveAlarms({
  devices = [ROOF],
  rules = [],
  answer = () => ({ alarms: [alarm()], next_before: null }),
}: {
  devices?: Array<DeviceRead>;
  rules?: Array<AlarmRule>;
  answer?: (search: URLSearchParams) => { alarms: Array<Alarm>; next_before: string | null };
} = {}) {
  const asked: Array<Record<string, string>> = [];
  serveConsole({ me: ME, meshes: [OWN] });
  server.use(
    http.get(`${API}/meshes/${OWN.id}/devices`, () => HttpResponse.json(devices)),
    http.get(`${API}/meshes/${OWN.id}/alarm-rules`, () => HttpResponse.json(rules)),
    http.get(`${API}/devices/:uuid/alarm-rules`, () => HttpResponse.json(rules)),
    http.get(`${API}/devices/:uuid/measurements`, () => HttpResponse.json([measurement(TEMPERATURE)])),
    http.get(`${API}/devices/:uuid/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/devices/${ROOF.uuid}`, () => HttpResponse.json(ROOF)),
    http.get(`${API}/measurements`, () => HttpResponse.json([measurement(TEMPERATURE).measurement_type])),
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
  // The channel has no alarm left, so its unit cannot come from one.
  expect(await within(row).findByText("Read 61.5 °C")).toBeTruthy();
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
  expect(await screen.findByText(/only the daily count is stored/)).toBeTruthy();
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

test("two alarms that went off on one reading are two rows, each with its name and severity", async () => {
  const warm = alarmRule(ROOF.uuid, TEMPERATURE, { name: "Getting warm", valid_max: 40 });
  const hot = alarmRule(ROOF.uuid, TEMPERATURE, { name: "Too hot", severity: "critical", valid_max: 60 });
  serveAlarms({
    rules: [warm, hot],
    answer: () => ({
      alarms: [alarm({ rule_id: warm.id, severity: "warning" }), alarm({ rule_id: hot.id, severity: "critical" })],
      next_before: null,
    }),
  });
  renderApp("/console/alarms");

  expect(within(await screen.findByRole("row", { name: /Getting warm/ })).getByText("Warning")).toBeTruthy();
  expect(within(screen.getByRole("row", { name: /Too hot/ })).getByText("Critical")).toBeTruthy();
});

test("the configured tab has a row per alarm, which can be paused", async () => {
  const rule = alarmRule(ROOF.uuid, TEMPERATURE, { name: "Greenhouse", valid_min: -10, valid_max: 60 });
  serveAlarms({ rules: [rule, alarmRule(ROOF.uuid, null, { is_enabled: false })] });
  const saved = record("put", `/devices/${ROOF.uuid}/alarm-rules/${rule.id}`, () => HttpResponse.json(rule));
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  const range = await screen.findByRole("row", { name: /Greenhouse/ });
  expect(within(range).getByText("Outside -10 to 60 °C")).toBeTruthy();
  expect(within(range).getByText("Active")).toBeTruthy();
  const silence = screen.getByRole("row", { name: /Whole device/ });
  expect(within(silence).getByText("Silent for 1 h")).toBeTruthy();
  expect(within(silence).getByText("Paused")).toBeTruthy();

  await user.click(within(range).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Pause" }));
  await waitFor(() => expect(saved).toEqual([{ is_enabled: false }]));
});

test("an alarm that can't be paused says so above the table", async () => {
  const rule = alarmRule(ROOF.uuid, TEMPERATURE, { valid_max: 60 });
  serveAlarms({ rules: [rule] });
  record("put", `/devices/${ROOF.uuid}/alarm-rules/${rule.id}`, () => problem(502, "The change was not published."));
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  await user.click(within(await screen.findByRole("row", { name: /Above 60/ })).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Pause" }));
  expect(await screen.findByText(/The alarm was not changed\./)).toBeTruthy();
});

test("an alarm is deleted only once confirmed, by a dialog that tells it from one with the same limits", async () => {
  const rule = alarmRule(ROOF.uuid, TEMPERATURE, { name: "Too hot", severity: "critical", valid_max: 60 });
  serveAlarms({ rules: [rule, alarmRule(ROOF.uuid, TEMPERATURE, { name: "Getting warm", valid_max: 60 })] });
  const deleted = record(
    "delete",
    `/devices/${ROOF.uuid}/alarm-rules/${rule.id}`,
    () => new HttpResponse(null, { status: 204 }),
  );
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  await user.click(within(await screen.findByRole("row", { name: /Too hot/ })).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
  const dialog = await screen.findByRole("alertdialog").catch(() => screen.findByRole("dialog"));
  expect(within(dialog).getByText(/^Roof sensor, Temperature, Too hot, Above 60 °C, Critical\./)).toBeTruthy();
  expect(deleted).toHaveLength(0);
  await user.click(within(dialog).getByRole("button", { name: "Delete alarm" }));
  await waitFor(() => expect(deleted).toHaveLength(1));
});

test("editing an alarm's name leaves alone a duration its field can only show rounded", async () => {
  const rule = alarmRule(ROOF.uuid, null, { duration_seconds: 100 });
  serveAlarms({ rules: [rule] });
  const saved = record("put", `/devices/${ROOF.uuid}/alarm-rules/${rule.id}`, () => HttpResponse.json(rule));
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  await user.click(within(await screen.findByRole("row", { name: /Whole device/ })).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit alarm" });
  await user.type(within(dialog).getByRole("textbox", { name: "Name (optional)" }), "Radio down");
  await user.click(within(dialog).getByRole("button", { name: "Save alarm" }));

  await waitFor(() => expect(saved).toEqual([{ name: "Radio down", severity: "warning" }]));
});

test("an alarm whose limits were copied crossed can still be renamed", async () => {
  const rule = alarmRule(ROOF.uuid, TEMPERATURE, { valid_min: 60, valid_max: 40 });
  serveAlarms({ rules: [rule] });
  const saved = record("put", `/devices/${ROOF.uuid}/alarm-rules/${rule.id}`, () => HttpResponse.json(rule));
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  await user.click(within(await screen.findByRole("row", { name: /Roof sensor/ })).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit alarm" });
  await user.type(within(dialog).getByRole("textbox", { name: "Name (optional)" }), "Roof");
  await user.click(within(dialog).getByRole("button", { name: "Save alarm" }));

  await waitFor(() => expect(saved).toEqual([{ name: "Roof", severity: "warning" }]));
});

test("an alarm can be changed before its device is in the list of devices", async () => {
  const unlisted = uuidOf(2, 9);
  const rule = alarmRule(unlisted, TEMPERATURE, { name: "New node", valid_max: 60 });
  serveAlarms({ rules: [rule] });
  const saved = record("put", `/devices/${unlisted}/alarm-rules/${rule.id}`, () => HttpResponse.json(rule));
  const user = userEvent.setup();
  renderApp("/console/alarms?tab=configured");

  await user.click(within(await screen.findByRole("row", { name: /New node/ })).getByRole("button"));
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit alarm" });
  await user.type(within(dialog).getByRole("textbox", { name: "Above (°C)" }), "5");
  await user.click(within(dialog).getByRole("button", { name: "Save alarm" }));

  await waitFor(() => expect(saved).toEqual([expect.objectContaining({ valid_max: 605 })]));
});

/** Opens "New alarm" and picks what to watch. The mesh's only device comes chosen. */
async function openNewAlarm(watched: string) {
  const user = userEvent.setup();
  const { client } = renderApp("/console/alarms");
  await screen.findByRole("row", { name: /Roof sensor/ });
  await user.click(screen.getByRole("button", { name: "New alarm" }));
  const dialog = await screen.findByRole("dialog", { name: "New alarm" });
  const watch = within(dialog).getByRole("combobox", { name: "Channel or device" });
  await waitFor(() => expect(watch.hasAttribute("disabled")).toBe(false));
  await user.click(watch);
  await user.click(await screen.findByRole("option", { name: watched }));
  return { user, dialog, client };
}

const recordCreated = () =>
  record("post", `/devices/${ROOF.uuid}/alarm-rules`, () =>
    HttpResponse.json(alarmRule(ROOF.uuid, TEMPERATURE), { status: 201 }),
  );

test("a new alarm needs one limit, not both", async () => {
  serveAlarms();
  const created = recordCreated();
  const { user, dialog } = await openNewAlarm("Temperature");

  await user.click(await within(dialog).findByRole("button", { name: "Create alarm" }));
  expect(await within(dialog).findByText("Fill in at least one limit.")).toBeTruthy();
  expect(created).toEqual([]);

  await user.type(within(dialog).getByRole("textbox", { name: "Above (°C)" }), "0");
  await user.type(within(dialog).getByRole("textbox", { name: "Below (°C)" }), "5");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  expect(await within(dialog).findByText("This must be higher than the other limit.")).toBeTruthy();
  expect(created).toEqual([]);

  await user.clear(within(dialog).getByRole("textbox", { name: "Below (°C)" }));
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  await waitFor(() =>
    expect(created).toEqual([
      { channel: TEMPERATURE, detector: "range", name: "", severity: "warning", valid_min: null, valid_max: 0 },
    ]),
  );
});

test("a new silence alarm suggests three missed messages, and warns of a wait shorter than one", async () => {
  serveAlarms({ devices: [{ ...ROOF, publish_interval_seconds: 900 }] });
  const created = recordCreated();
  const { user, dialog } = await openNewAlarm("Whole device (absence alarm)");

  const wait = await within(dialog).findByRole("textbox", { name: "For at least" });
  expect((wait as HTMLInputElement).value).toBe("45");
  await user.clear(wait);
  await user.type(wait, "5");
  expect(await within(dialog).findByText(/would be raised between two normal messages/)).toBeTruthy();
  await user.clear(wait);
  await user.type(wait, "0.5");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  expect(await within(dialog).findByText("Between 1 minute and 30 days.")).toBeTruthy();
  expect(created).toEqual([]);

  await user.clear(wait);
  await user.type(wait, "30");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  await waitFor(() =>
    expect(created).toEqual([{ detector: "absence", name: "", severity: "warning", duration_seconds: 1800 }]),
  );
});

test("a new alarm waits the time shown, even if the device's settings change meanwhile", async () => {
  const devices = [{ ...ROOF, publish_interval_seconds: 900 }];
  serveAlarms({ devices });
  const created = recordCreated();
  const { user, dialog, client } = await openNewAlarm("Whole device (absence alarm)");
  const wait = await within(dialog).findByRole("textbox", { name: "For at least" });

  // 45 minutes is too short for hourly messages, so the warning shows that the change arrived.
  devices[0] = { ...ROOF, publish_interval_seconds: 3600 };
  await client.refetchQueries({ type: "active" });
  expect(await within(dialog).findByText(/would be raised between two normal messages/)).toBeTruthy();
  expect((wait as HTMLInputElement).value).toBe("45");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  await waitFor(() => expect(created).toEqual([expect.objectContaining({ duration_seconds: 2700 })]));
});

/** Leaves a new alarm being saved until the function it returns is called. */
function holdCreated() {
  let answer = () => {};
  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });
  server.use(
    http.post(`${API}/devices/${ROOF.uuid}/alarm-rules`, async () => {
      await answered;
      return HttpResponse.json(alarmRule(ROOF.uuid, TEMPERATURE), { status: 201 });
    }),
  );
  return () => answer();
}

test("a dialog closed while saving does not close the one opened since", async () => {
  serveAlarms();
  const answer = holdCreated();
  const { user, dialog, client } = await openNewAlarm("Temperature");
  await user.type(await within(dialog).findByRole("textbox", { name: "Above (°C)" }), "50");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  await user.click(screen.getByRole("button", { name: "New alarm" }));
  await screen.findByRole("dialog", { name: "New alarm" });
  answer();
  await waitFor(() => expect(client.isMutating()).toBe(0));
  expect(screen.getByRole("dialog", { name: "New alarm" })).toBeTruthy();
});

test("what a new alarm watches can't change while it is being saved", async () => {
  serveAlarms();
  const answer = holdCreated();
  const { user, dialog } = await openNewAlarm("Temperature");
  await user.type(await within(dialog).findByRole("textbox", { name: "Above (°C)" }), "50");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));

  await within(dialog).findByRole("button", { name: "Saving" });
  for (const name of ["Device", "Channel or device", "Alert when"]) {
    expect(within(dialog).getByRole("combobox", { name }).hasAttribute("disabled")).toBe(true);
  }
  answer();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("a channel that already has alarms says how many, and what the API refuses is shown", async () => {
  serveAlarms({ rules: [alarmRule(ROOF.uuid, TEMPERATURE, { valid_max: 40 }), alarmRule(ROOF.uuid, null)] });
  record("post", `/devices/${ROOF.uuid}/alarm-rules`, () =>
    HttpResponse.json({ non_field_errors: ["A channel can have at most 10 alarms."] }, { status: 400 }),
  );
  const { user, dialog } = await openNewAlarm("Temperature");

  expect(await within(dialog).findByText(/It already has 1 alarm\./)).toBeTruthy();
  await user.type(within(dialog).getByRole("textbox", { name: "Above (°C)" }), "50");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));
  expect(await within(dialog).findByText(/A channel can have at most 10 alarms\./)).toBeTruthy();
});
