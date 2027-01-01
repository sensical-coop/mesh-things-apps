import type {
  DeviceMeasurement,
  DeviceQualityResponse,
  DeviceRead,
  DeviceTelemetryVariant,
  LatestReadingsResponse,
  Mesh,
  OwnerRead,
} from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, onTestFinished, test, vi } from "vitest";
import { freezeDate } from "./clock.ts";
import { MESH_ID, alarmRule, device as deviceFixture, exportRow, mesh, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server, record } from "./server.ts";

// jsdom has no canvas, and ECharts throws drawing real points on a null context: the chart renders nothing here.
void vi.mock("@mtt/ui/vendor/evilcharts/charts/echarts-area-chart", () => {
  const part = () => null;
  const parts = { Grid: part, XAxis: part, YAxis: part, Tooltip: part, Legend: part, Area: part, ActiveDot: part };
  return { EChartsAreaChart: Object.assign(() => null, parts) };
});
void vi.mock("@mtt/ui/vendor/evilcharts/charts/echarts-pie-chart", () => {
  const part = () => null;
  return { EChartsPieChart: Object.assign(() => null, { Tooltip: part, Pie: part }) };
});

const ME = ownerProfile();
const DEVICE_ID = deviceFixture().uuid;
const VARIANT_ID = uuidOf(3, 1);
const MEASUREMENT_ID = uuidOf(4, 1);
const STAMP = "2026-01-01T00:00:00Z";

/** A device that has reported lately, with a telemetry variant. */
const device = (overrides: Partial<DeviceRead> = {}): DeviceRead =>
  deviceFixture({
    node_id: 123_456,
    name: "Rooftop",
    role: "sensor",
    reading_interval_seconds: 300,
    publish_interval_seconds: 300,
    last_seen: "2026-06-01T12:00:00Z",
    protocol: "2.8",
    telemetry_variant_ids: [VARIANT_ID],
    ...overrides,
  });

const MESH = mesh({
  label: null,
  is_public: false,
  source_id: null,
  terms_accepted_version: "mesh-1",
  terms_expires_at: null,
  paused_at: null,
  protocol: "2.8",
});

const MEASUREMENT: DeviceMeasurement = {
  id: MEASUREMENT_ID,
  telemetry_variant_id: VARIANT_ID,
  measurement_type: {
    id: uuidOf(5, 1),
    payload_kind: "environment",
    field_name: "temperature",
    channel: "environment.temperature",
    origin: "measured",
    display_name: "Temperature",
    description: null,
    native_unit: "°C",
    quantity_kind: "physical_property",
    vocabulary_uri: null,
    created_at: STAMP,
    updated_at: STAMP,
  },
  produced_by: null,
  first_seen: STAMP,
  last_seen: STAMP,
};

const VARIANT: DeviceTelemetryVariant = {
  id: uuidOf(6, 1),
  telemetry_variant: {
    id: VARIANT_ID,
    payload_kind: "environment",
    name: "Environment",
    description: null,
    default_reading_interval_seconds: 300,
    created_at: STAMP,
    updated_at: STAMP,
  },
  first_seen: STAMP,
  last_seen: STAMP,
};

const LATEST: LatestReadingsResponse = { mesh_id: MESH_ID, node_id: 123_456, readings: [] };
const QUALITY: DeviceQualityResponse = {
  mesh_id: MESH_ID,
  node_id: 123_456,
  start: STAMP,
  stop: STAMP,
  points_ingested: 0,
  range_ratio: null,
  alarms_by_detector: {},
  channels: [],
};

const TRAFFIC = {
  mesh_id: MESH_ID,
  node_id: 123_456,
  range: "7d",
  window: "1h",
  hourly_start: STAMP,
  packets: 0,
  receptions: 0,
  gateways: [],
  ports: [],
  points: [],
};
const TRACK = { mesh_id: MESH_ID, node_id: 123_456, payload_kind: "device:position", series: [] };

/** Every route the device page calls on open; `dev` is what `GET /devices/{uuid}` answers. */
function serve(dev: DeviceRead, { me = ME, mesh = MESH }: { me?: OwnerRead; mesh?: Mesh } = {}) {
  serveConsole({ me, selfHosted: true });
  server.use(
    http.get(`${API}/devices/${DEVICE_ID}`, () => HttpResponse.json(dev)),
    http.get(`${API}/meshes/${MESH_ID}`, () => HttpResponse.json(mesh)),
    http.get(`${API}/measurements`, () => HttpResponse.json([MEASUREMENT.measurement_type])),
    http.get(`${API}/devices/${DEVICE_ID}/measurements`, () => HttpResponse.json([MEASUREMENT])),
    http.get(`${API}/devices/${DEVICE_ID}/alarm-rules`, () => HttpResponse.json([])),
    http.get(`${API}/devices/${DEVICE_ID}/telemetry-variants`, () => HttpResponse.json([VARIANT])),
    http.get(`${API}/readings/devices/${DEVICE_ID}/latest`, () => HttpResponse.json(LATEST)),
    http.get(`${API}/readings/devices/${DEVICE_ID}/quality`, () => HttpResponse.json(QUALITY)),
    http.get(`${API}/readings/devices/${DEVICE_ID}/traffic`, () => HttpResponse.json(TRAFFIC)),
    http.get(`${API}/readings/devices/${DEVICE_ID}`, () => HttpResponse.json(TRACK)),
    http.get(`${API}/meshes/${MESH_ID}/links`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/devices/${DEVICE_ID}/postprocessings`, () => HttpResponse.json([])),
    http.get(`${API}/postprocessing-blueprints`, () => HttpResponse.json([])),
    http.get(`${API}/algorithms`, () => HttpResponse.json([])),
    http.get(`${API}/detectors`, () =>
      HttpResponse.json([
        { name: "completeness", scope: "measurement", requires: [], description: "Readings arrive on time." },
        { name: "range", scope: "measurement", requires: [], description: "Values stay in range." },
      ]),
    ),
  );
}

const OTHERS_MESH: Mesh = {
  ...MESH,
  owner_id: uuidOf(0, 2),
  is_public: true,
  source_id: undefined,
};

/** The device's own state chip, beside its name; the telemetry modules under it carry one each. */
async function headerState(state: "Live" | "Silent") {
  const heading = await screen.findByRole("heading", { level: 1, name: "Rooftop" });
  return within(heading.parentElement!).getByText(state);
}

async function openSettings() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Edit settings" }));
  return { user, dialog: await screen.findByRole("dialog") };
}

/** Records the body of every PUT to the device. */
function captureDeviceUpdates(updated: DeviceRead = device()) {
  const sent = record("put", `/devices/${DEVICE_ID}`, () => HttpResponse.json(updated));
  return sent;
}

test("a device never heard from is Silent, and one discovered recently counts from its discovery", async () => {
  freezeDate("2026-06-01T12:10:00Z");
  serve(device({ last_seen: null, discovered_at: null }));
  const { unmount } = renderApp(`/console/devices/${DEVICE_ID}`);
  expect(await headerState("Silent")).toBeTruthy();
  unmount();

  serve(device({ last_seen: null, discovered_at: "2026-06-01T12:05:00Z" }));
  renderApp(`/console/devices/${DEVICE_ID}`);
  expect(await headerState("Live")).toBeTruthy();
});

test("a device on a newer firmware than any supported one warns that readings may be lost", async () => {
  serve(device({ protocol_mismatch: true, observed_protocol: "unsupported" }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText(/newer than Mesh Things can decode/)).toBeTruthy();
});

test("a device sending fields its mesh's protocol lacks offers the mesh owner a way to change it", async () => {
  serve(device({ protocol_mismatch: true, observed_protocol: "2.8", protocol: "2.7" }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText(/Meshtastic 2\.7 can't decode everything/)).toBeTruthy();
  expect(await screen.findByRole("button", { name: "Change mesh protocol" })).toBeTruthy();
});

test("a device on an older firmware than its mesh is told to update, with no mesh action", async () => {
  serve(device({ protocol_mismatch: true, protocol: "2.8", firmware_protocol: "2.7" }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(
    await screen.findByText(/This device uses Meshtastic 2\.7, which is older than the 2\.8 version of the mesh/),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Change mesh protocol" })).toBeNull();
});

test("a matching protocol shows no notice", async () => {
  freezeDate("2026-06-01T12:10:00Z");
  serve(device());
  renderApp(`/console/devices/${DEVICE_ID}`);

  await headerState("Live");
  expect(screen.queryByText("Protocol mismatch")).toBeNull();
});

test("a viewer of someone else's public mesh cannot edit the device, nor sees notices for its owner", async () => {
  serve(device({ protocol_mismatch: true, observed_protocol: "2.8", protocol: "2.7" }), { mesh: OTHERS_MESH });
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await within(await screen.findByRole("main")).findByRole("link", { name: "LongFast" })).toBeTruthy();
  expect(screen.queryByText(/Meshtastic 2\.7 can't decode everything/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit settings" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Change mesh protocol" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Set location" })).toBeNull();
});

test("settings send the typed coordinates, taking a comma as the decimal mark", async () => {
  serve(device());
  const sent = captureDeviceUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.type(within(dialog).getByLabelText("Latitude"), "41,3851");
  await user.type(within(dialog).getByLabelText("Longitude"), "-2.17");
  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({
    is_allowed: true,
    is_gateway: false,
    reading_interval_seconds: 300,
    publish_interval_seconds: 300,
    latitude: 41.3851,
    longitude: -2.17,
  });
});

test("settings refuse coordinates that are not decimal degrees or out of range, sending nothing", async () => {
  serve(device());
  const sent = captureDeviceUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.type(within(dialog).getByLabelText("Latitude"), "91");
  await user.type(within(dialog).getByLabelText("Longitude"), "12°E");
  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  expect(await within(dialog).findAllByText("Enter decimal degrees, e.g. 41.3851.")).toHaveLength(2);
  expect(sent).toEqual([]);
});

test("settings need latitude and longitude together", async () => {
  serve(device());
  const sent = captureDeviceUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.type(within(dialog).getByLabelText("Latitude"), "41.38");
  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  expect(await within(dialog).findByText("Latitude and longitude must be provided together.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("clearing both coordinates sends null so the node's own position is used again", async () => {
  serve(device({ latitude: 41.3851, longitude: 2.17, location_overridden: true }));
  const sent = captureDeviceUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.clear(within(dialog).getByLabelText("Latitude"));
  await user.clear(within(dialog).getByLabelText("Longitude"));
  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ latitude: null, longitude: null });
});

test("a DRF 400 on saving settings is reported in the dialog", async () => {
  serve(device());
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}`, () =>
      HttpResponse.json({ detail: "Device is archived." }, { status: 400 }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  expect(await within(dialog).findByText(/The settings were not saved\..* Device is archived\./)).toBeTruthy();
});

test("a channel's alarm is made from its device, already chosen with the channel", async () => {
  serve(device());
  const created = record("post", `/devices/${DEVICE_ID}/alarm-rules`, () =>
    HttpResponse.json(alarmRule(DEVICE_ID, "environment.temperature"), { status: 201 }),
  );
  const user = userEvent.setup();
  renderApp(`/console/devices/${DEVICE_ID}`);
  await user.click(await screen.findByRole("tab", { name: "Processing" }));
  await user.click(await screen.findByRole("button", { name: "Alarms for Temperature" }));
  const dialog = await screen.findByRole("dialog", { name: "New alarm" });

  await user.type(await within(dialog).findByRole("textbox", { name: "Below (°C)" }), "-10.5");
  await user.click(within(dialog).getByRole("button", { name: "Create alarm" }));

  await expect
    .poll(() => created)
    .toEqual([
      {
        channel: "environment.temperature",
        detector: "range",
        name: "",
        severity: "warning",
        valid_min: -10.5,
        valid_max: null,
      },
    ]);
});

test("a blocked device offers no alarm on its channels", async () => {
  serve(device({ is_allowed: false }));
  const user = userEvent.setup();
  renderApp(`/console/devices/${DEVICE_ID}`);
  await user.click(await screen.findByRole("tab", { name: "Processing" }));

  expect(await screen.findByRole("button", { name: "View chart" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Alarms for/ })).toBeNull();
});

test("settings warn when the device would publish less often than a silence alarm waits", async () => {
  serve(device());
  server.use(
    http.get(`${API}/devices/${DEVICE_ID}/alarm-rules`, () =>
      HttpResponse.json([
        alarmRule(DEVICE_ID, null, { duration_seconds: 900 }),
        alarmRule(DEVICE_ID, null, { duration_seconds: 120, is_enabled: false }),
      ]),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  expect(await screen.findByText("Silent for 15 min, Silent for 2 min (paused)")).toBeTruthy();
  const { user, dialog } = await openSettings();

  const interval = within(dialog).getByRole("textbox", { name: "Publish interval (s)" });
  expect(within(dialog).queryByText(/would be raised between two normal messages/)).toBeNull();
  await user.clear(interval);
  await user.type(interval, "1800");
  expect(await within(dialog).findByText(/would be raised between two normal messages/)).toBeTruthy();
});

test("each dashboard section says beside its title whether it is live, by its own interval", async () => {
  freezeDate("2026-06-01T12:20:00Z");
  serve(device({ reading_interval_seconds: null }));
  const variant = (n: number, payload_kind: string, name: string, default_reading_interval_seconds: number) => ({
    ...VARIANT,
    id: `60000000-0000-4000-8000-00000000000${n}`,
    telemetry_variant: {
      ...VARIANT.telemetry_variant,
      id: `30000000-0000-4000-8000-00000000000${n}`,
      payload_kind,
      name,
      default_reading_interval_seconds,
    },
    last_seen: "2026-06-01T12:00:00Z",
  });
  const derived: DeviceMeasurement = {
    ...MEASUREMENT,
    id: uuidOf(4, 3),
    telemetry_variant_id: uuidOf(3, 3),
    measurement_type: {
      ...MEASUREMENT.measurement_type,
      field_name: "dew_point",
      channel: "derived.dew_point",
      origin: "computed",
    },
  };
  server.use(
    http.get(`${API}/devices/${DEVICE_ID}/measurements`, () => HttpResponse.json([MEASUREMENT, derived])),
    http.get(`${API}/devices/${DEVICE_ID}/telemetry-variants`, () =>
      HttpResponse.json([
        variant(1, "telemetry:environment_metrics", "Environment Metrics", 1800),
        variant(2, "computed:quality", "Data quality metrics", 60),
        variant(3, "computed:derived", "Derived", 60),
      ]),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);

  const environment = await screen.findByRole("heading", { name: "Environment Metrics" });
  expect(within(environment.parentElement!).getByText("Live")).toBeTruthy();
  const computed = await screen.findByRole("heading", { name: "Computed" });
  expect(within(computed.parentElement!).getByText("Silent")).toBeTruthy();
});

test("a dashboard card opens its chart in a dialog, with the min, max and mean of what it shows", async () => {
  serve(device());
  server.use(
    http.get(`${API}/readings/devices/${DEVICE_ID}/latest`, () =>
      HttpResponse.json({
        ...LATEST,
        readings: [
          {
            payload_kind: "environment",
            field_name: "temperature",
            channel: "environment.temperature",
            value: 22,
            time: "2026-06-01T12:00:00Z",
            unit: "°C",
            quantity_kind: null,
            vocabulary_uri: null,
            origin: "measured",
          },
        ],
      }),
    ),
    http.get(`${API}/readings/devices/${DEVICE_ID}`, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get("payload_kind") === "environment"
          ? {
              ...TRACK,
              payload_kind: "environment",
              series: [
                {
                  channel: "environment.temperature",
                  points: [
                    { time: "2026-06-01T10:00:00Z", value: 18 },
                    { time: "2026-06-01T11:00:00Z", value: 24 },
                  ],
                },
              ],
            }
          : TRACK,
      ),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Open the Temperature chart" }));

  const dialog = await screen.findByRole("dialog", { name: "Temperature" });
  expect(await within(dialog).findByText("18 °C")).toBeTruthy();
  expect(within(dialog).getByText("24 °C")).toBeTruthy();
  expect(within(dialog).getByText("21 °C")).toBeTruthy();
  expect(within(dialog).getByRole("button", { name: "Zoom out" })).toBeTruthy();

  await user.click(within(dialog).getByRole("button", { name: "Close chart" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("the dashboard reads a family's charts in one request, and the chart dialog opens on it", async () => {
  const humidity: DeviceMeasurement = {
    ...MEASUREMENT,
    id: uuidOf(4, 2),
    measurement_type: {
      ...MEASUREMENT.measurement_type,
      id: uuidOf(5, 2),
      field_name: "relative_humidity",
      channel: "environment.relative_humidity",
      native_unit: "%",
    },
  };
  const asked: Array<string> = [];
  serve(device());
  server.use(
    http.get(`${API}/measurements`, () => HttpResponse.json([MEASUREMENT.measurement_type, humidity.measurement_type])),
    http.get(`${API}/devices/${DEVICE_ID}/measurements`, () => HttpResponse.json([MEASUREMENT, humidity])),
    http.get(`${API}/readings/devices/${DEVICE_ID}`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.get("payload_kind") === "device:position") {
        return HttpResponse.json(TRACK);
      }
      asked.push(params.get("channel") ?? `payload_kind=${params.get("payload_kind")}`);
      return HttpResponse.json({
        ...TRACK,
        payload_kind: "environment",
        series: [
          { channel: "environment.temperature", points: [{ time: "2026-06-01T10:00:00Z", value: 18 }] },
          { channel: "environment.relative_humidity", points: [{ time: "2026-06-01T10:00:00Z", value: 55 }] },
        ],
      });
    }),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  await screen.findByRole("button", { name: "Open the Relative humidity chart" });
  await waitFor(() => expect(asked).toContain("payload_kind=environment"));
  expect(asked).toEqual(["payload_kind=environment"]);
});

test("View chart on the Processing tab opens the chart dialog there, without leaving the tab", async () => {
  serve(device());
  renderApp(`/console/devices/${DEVICE_ID}`);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("tab", { name: "Processing" }));
  await user.click(await screen.findByRole("button", { name: "View chart" }));

  expect(await screen.findByRole("dialog", { name: "Temperature" })).toBeTruthy();
  // The modal hides the page from the a11y tree; the tab underneath is still Processing.
  expect(screen.getByRole("tab", { name: "Processing", selected: true, hidden: true })).toBeTruthy();
});

const linkEnd = (uuid: string, name: string) => ({
  uuid,
  name,
  label: null,
  short_name: null,
  latitude: null,
  longitude: null,
});

test("the Network tab follows its range picker and leaves out what the device never reported", async () => {
  const GATEWAY = device({
    uuid: uuidOf(2, 2),
    node_id: 999,
    name: "Roof gateway",
    is_gateway: true,
  });
  const asked: Array<string> = [];
  serve(device());
  server.use(
    http.get(`${API}/readings/devices/${DEVICE_ID}/traffic`, ({ request }) => {
      asked.push(`traffic ${new URL(request.url).searchParams.get("range")}`);
      return HttpResponse.json({
        ...TRAFFIC,
        range: "7d",
        window: "6h",
        packets: 10,
        receptions: 15,
        ports: [
          { portnum: 67, name: "TELEMETRY_APP", packets: 8, points: [] },
          { portnum: 4, name: "NODEINFO_APP", packets: 2, points: [] },
        ],
      });
    }),
    http.get(`${API}/meshes/${MESH_ID}/links`, ({ request }) => {
      asked.push(`links ${new URL(request.url).searchParams.get("since")}`);
      return HttpResponse.json([
        {
          from_node: 123_456,
          to_node: 999,
          from_device: linkEnd(DEVICE_ID, "Rooftop"),
          to_device: linkEnd(GATEWAY.uuid, "Roof gateway"),
          source: "direct",
          samples: 10,
          snr_mean: 6.4,
          last_snr: 6,
          first_seen: STAMP,
          last_seen: STAMP,
          distance_km: null,
        },
      ]);
    }),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () => HttpResponse.json([device(), GATEWAY])),
  );
  // nuqs adds the range to the params it reads off window.location, which the tests' memory history leaves empty.
  window.history.replaceState(null, "", "?tab=network");
  onTestFinished(() => window.history.replaceState(null, "", "/"));
  renderApp(`/console/devices/${DEVICE_ID}?tab=network`);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("combobox", { name: "Range" }));
  await user.click(await screen.findByRole("option", { name: "Last 7 days" }));

  expect(await screen.findByText("Telemetry")).toBeTruthy();
  expect(screen.getByText("Node info")).toBeTruthy();
  // 15 receptions of 10 packets: each packet reached 1.5 gateways.
  expect(screen.getByText("1.5×")).toBeTruthy();
  expect(await screen.findByText("Heard by 1 node")).toBeTruthy();
  expect(await screen.findByText("Good, with Roof gateway")).toBeTruthy();
  expect(screen.getByText("No gateway heard this device directly in this range.")).toBeTruthy();
  expect(asked).toEqual(expect.arrayContaining(["traffic 7d", "links 7d"]));
  // No distance and no positions: neither the furthest neighbour nor the location history is drawn.
  expect(screen.queryByText("Furthest neighbor")).toBeNull();
  expect(screen.queryByText("Location history")).toBeNull();
  expect(screen.getByRole("link", { name: "Open Roof gateway" })).toBeTruthy();
});

test("the status KPIs average channel completeness and total the alarms of the last 24 hours by detector", async () => {
  serve(device());
  server.use(
    http.get(`${API}/readings/devices/${DEVICE_ID}/quality`, () =>
      HttpResponse.json({
        ...QUALITY,
        points_ingested: 1200,
        range_ratio: 0.75,
        alarms_by_detector: { range: 3, flat_value: 1, completeness: 0 },
        channels: [
          {
            channel: "environment.temperature",
            completeness_ratio: 1,
            observed: 288,
            expected: 288,
            largest_gap_seconds: 300,
          },
          {
            channel: "environment.humidity",
            completeness_ratio: 0.5,
            observed: 144,
            expected: 288,
            largest_gap_seconds: 3600,
          },
        ],
      }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await within(await screen.findByRole("group", { name: "Completeness" })).findByText("75%")).toBeTruthy();
  expect(screen.getByText("Range 3 · Flat value 1")).toBeTruthy();
  expect(within(screen.getByRole("group", { name: "Alarms" })).getByText("4")).toBeTruthy();
});

test("a card says its reading is out of the valid range, and the chart dialog says what that range is", async () => {
  freezeDate("2026-06-01T12:10:00Z");
  serve(device());
  server.use(
    http.get(`${API}/devices/${DEVICE_ID}/alarm-rules`, () =>
      HttpResponse.json([alarmRule(DEVICE_ID, "environment.temperature", { valid_max: 20 })]),
    ),
    http.get(`${API}/readings/devices/${DEVICE_ID}/latest`, () =>
      HttpResponse.json({
        ...LATEST,
        readings: [
          {
            payload_kind: "environment",
            field_name: "temperature",
            channel: "environment.temperature",
            value: 22,
            time: "2026-06-01T12:09:00Z",
            unit: "°C",
            quantity_kind: null,
            vocabulary_uri: null,
            origin: "measured",
          },
        ],
      }),
    ),
    http.get(`${API}/readings/devices/${DEVICE_ID}`, () =>
      HttpResponse.json({
        ...TRACK,
        payload_kind: "environment",
        series: [{ channel: "environment.temperature", points: [{ time: "2026-06-01T12:00:00Z", value: 18 }] }],
      }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText("Out of range")).toBeTruthy();
  await userEvent.setup().click(screen.getByRole("button", { name: "Open the Temperature chart" }));
  const dialog = await screen.findByRole("dialog", { name: "Temperature" });
  expect(await within(dialog).findByText("≤ 20 °C")).toBeTruthy();
});

test("the CSV dialog offers quick ranges and says once how far this device's download is", async () => {
  const row = exportRow({ status: "running", url: null, size: null, days_done: 1, node_ids: [123_456] });
  serve(device());
  server.use(
    http.get(`${API}/readings/exports`, () => HttpResponse.json([row])),
    http.get(`${API}/readings/meshes/${MESH_ID}/exports`, () => HttpResponse.json([row])),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Download CSV" }));
  const dialog = within(await screen.findByRole("dialog"));

  expect(await dialog.findByRole("progressbar", { name: "1 of 3 days" })).toBeTruthy();
  expect(dialog.getAllByText(/1 of 3 days/)).toHaveLength(1);
  await user.click(dialog.getByRole("button", { name: "Last 30 days" }));
  expect(dialog.getByText("30 days (UTC), up to 366.")).toBeTruthy();
});

test("an address from before the Status and Dashboard tabs became one opens the merged tab", async () => {
  serve(device());
  renderApp(`/console/devices/${DEVICE_ID}?tab=dashboard`);

  expect(await screen.findByRole("heading", { name: "Quality" })).toBeTruthy();
});
