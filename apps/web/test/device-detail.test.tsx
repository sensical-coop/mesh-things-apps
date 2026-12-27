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
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { MESH_ID, device as deviceFixture, exportRow, mesh } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

// jsdom has no canvas, and ECharts throws drawing real points on a null context: the chart renders nothing here.
vi.mock("@mtt/ui/vendor/evilcharts/charts/echarts-area-chart", () => {
  const part = () => null;
  const parts = { Grid: part, XAxis: part, YAxis: part, Tooltip: part, Legend: part, Area: part, ActiveDot: part };
  return { EChartsAreaChart: Object.assign(() => null, parts) };
});
vi.mock("@mtt/ui/vendor/evilcharts/charts/echarts-pie-chart", () => {
  const part = () => null;
  return { EChartsPieChart: Object.assign(() => null, { Tooltip: part, Pie: part }) };
});

const ME = ownerProfile();
const DEVICE_ID = deviceFixture().uuid;
const VARIANT_ID = "30000000-0000-4000-8000-000000000001";
const MEASUREMENT_ID = "40000000-0000-4000-8000-000000000001";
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
    id: "50000000-0000-4000-8000-000000000001",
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
  enabled_detectors: null,
  effective_detectors: ["completeness"],
  valid_min: null,
  valid_max: null,
  first_seen: STAMP,
  last_seen: STAMP,
};

const VARIANT: DeviceTelemetryVariant = {
  id: "60000000-0000-4000-8000-000000000001",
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
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/devices/${DEVICE_ID}`, () => HttpResponse.json(dev)),
    http.get(`${API}/meshes/${MESH_ID}`, () => HttpResponse.json(mesh)),
    http.get(`${API}/measurements`, () => HttpResponse.json([MEASUREMENT.measurement_type])),
    http.get(`${API}/devices/${DEVICE_ID}/measurements`, () => HttpResponse.json([MEASUREMENT])),
    http.get(`${API}/devices/${DEVICE_ID}/telemetry-variants`, () => HttpResponse.json([VARIANT])),
    http.get(`${API}/readings/devices/${DEVICE_ID}/latest`, () => HttpResponse.json(LATEST)),
    http.get(`${API}/readings/devices/${DEVICE_ID}/quality`, () => HttpResponse.json(QUALITY)),
    http.get(`${API}/readings/devices/${DEVICE_ID}/traffic`, () => HttpResponse.json(TRAFFIC)),
    http.get(`${API}/readings/devices/${DEVICE_ID}`, () => HttpResponse.json(TRACK)),
    http.get(`${API}/meshes/${MESH_ID}/links`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/protocols`, () => HttpResponse.json([])),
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

afterEach(() => vi.useRealTimers());

/** Frozen clock the silence rule reads. The timers stay real: jsdom draws no frame again after a faked one is dropped. */
function at(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

const OTHERS_MESH: Mesh = {
  ...MESH,
  owner_id: "00000000-0000-4000-8000-000000000002",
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
  const sent: Array<unknown> = [];
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(updated);
    }),
  );
  return sent;
}

test("a device heard within five publish intervals shows Live", async () => {
  at("2026-06-01T12:20:00Z");
  serve(device({ last_seen: "2026-06-01T12:00:00Z", publish_interval_seconds: 300 }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await headerState("Live")).toBeTruthy();
});

test("a device not heard for more than five publish intervals shows Silent", async () => {
  at("2026-06-01T12:30:00Z");
  serve(device({ last_seen: "2026-06-01T12:00:00Z", publish_interval_seconds: 300 }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await headerState("Silent")).toBeTruthy();
});

test("a device never heard from is Silent, and one discovered recently counts from its discovery", async () => {
  at("2026-06-01T12:10:00Z");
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

  expect(await screen.findByText(/sends fields that Meshtastic 2\.7 can't decode/)).toBeTruthy();
  expect(await screen.findByRole("button", { name: "Change mesh protocol" })).toBeTruthy();
});

test("a device on an older firmware than its mesh is told to update, with no mesh action", async () => {
  serve(device({ protocol_mismatch: true, protocol: "2.8", firmware_protocol: "2.7" }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText(/firmware uses Meshtastic 2\.7, older than its mesh's 2\.8/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Change mesh protocol" })).toBeNull();
});

test("a matching protocol shows no notice", async () => {
  at("2026-06-01T12:10:00Z");
  serve(device());
  renderApp(`/console/devices/${DEVICE_ID}`);

  await headerState("Live");
  expect(screen.queryByText("Protocol mismatch")).toBeNull();
});

test("a viewer of someone else's public mesh cannot edit the device", async () => {
  serve(device({ protocol_mismatch: true, observed_protocol: "2.8", protocol: "2.7" }), { mesh: OTHERS_MESH });
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText(/sends fields that Meshtastic 2\.7 can't decode/)).toBeTruthy();
  expect(await within(screen.getByRole("main")).findByRole("link", { name: "LongFast" })).toBeTruthy();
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
    absence_detection_enabled: false,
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

async function openAlarms() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("tab", { name: "Processing" }));
  await user.click(await screen.findByRole("button", { name: "Alarms for Temperature" }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByRole("checkbox", { name: "Range" });
  return { user, dialog };
}

function captureMeasurementUpdates() {
  const sent: Array<unknown> = [];
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}/measurements/${MEASUREMENT_ID}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(MEASUREMENT);
    }),
  );
  return sent;
}

test("an alarm range with only a minimum is refused, sending nothing", async () => {
  serve(device());
  const sent = captureMeasurementUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openAlarms();

  await user.click(within(dialog).getByRole("checkbox", { name: "Range" }));
  await user.type(within(dialog).getByLabelText("Min"), "10");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));

  expect(await within(dialog).findByText("Min and max must be set or cleared together.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("an alarm range with both limits is sent with the chosen detectors", async () => {
  serve(device());
  const sent = captureMeasurementUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openAlarms();

  await user.click(within(dialog).getByRole("checkbox", { name: "Range" }));
  await user.type(within(dialog).getByLabelText("Min"), "-10");
  await user.type(within(dialog).getByLabelText("Max"), "45.5");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ enabled_detectors: ["completeness", "range"], valid_min: -10, valid_max: 45.5 });
});

async function saveRangeWithoutDetector() {
  const { user, dialog } = await openAlarms();
  await user.type(within(dialog).getByLabelText("Min"), "-10");
  await user.type(within(dialog).getByLabelText("Max"), "45");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));
  await within(dialog).findByText(/readings outside it will not raise an alarm/);
  return { user, dialog };
}

test("a range without its detector asks first, and can turn the detector on", async () => {
  serve(device());
  const sent = captureMeasurementUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await saveRangeWithoutDetector();

  expect(sent).toEqual([]);
  await user.click(within(dialog).getByRole("button", { name: "Turn on range alarms and save" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ enabled_detectors: ["completeness", "range"], valid_min: -10, valid_max: 45 });
});

test("a range without its detector can still be saved as it is, or taken back to the form", async () => {
  serve(device());
  const sent = captureMeasurementUpdates();
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await saveRangeWithoutDetector();

  await user.click(within(dialog).getByRole("button", { name: "Back" }));
  expect(within(dialog).getByLabelText("Min")).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));
  await user.click(await within(dialog).findByRole("button", { name: "Save without range alarms" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ enabled_detectors: ["completeness"], valid_min: -10, valid_max: 45 });
});

test("a failed save after turning range alarms on returns to the form with Range ticked", async () => {
  serve(device());
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}/measurements/${MEASUREMENT_ID}`, () =>
      HttpResponse.json({ detail: "Try later." }, { status: 503 }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await saveRangeWithoutDetector();

  await user.click(within(dialog).getByRole("button", { name: "Turn on range alarms and save" }));

  expect(await within(dialog).findByText(/The alarm settings were not saved/)).toBeTruthy();
  expect(within(dialog).getByRole("checkbox", { name: "Range" }).getAttribute("aria-checked")).toBe("true");
  expect((within(dialog).getByLabelText("Min") as HTMLInputElement).value).toBe("-10");
});

test("a DRF 400 on saving alarms is shown in the dialog", async () => {
  serve(device());
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}/measurements/${MEASUREMENT_ID}`, () =>
      HttpResponse.json({ valid_max: ["valid_max must be above valid_min."] }, { status: 400 }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openAlarms();

  await user.click(within(dialog).getByRole("checkbox", { name: "Range" }));
  await user.type(within(dialog).getByLabelText("Min"), "50");
  await user.type(within(dialog).getByLabelText("Max"), "10");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));

  expect(await within(dialog).findByText("valid_max must be above valid_min.")).toBeTruthy();
  expect(within(dialog).getByText(/The alarm settings were not saved/)).toBeTruthy();
});

test("each dashboard section says beside its title whether it is live, by its own interval", async () => {
  at("2026-06-01T12:20:00Z");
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
    id: "40000000-0000-4000-8000-000000000003",
    telemetry_variant_id: "30000000-0000-4000-8000-000000000003",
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
    id: "40000000-0000-4000-8000-000000000002",
    measurement_type: {
      ...MEASUREMENT.measurement_type,
      id: "50000000-0000-4000-8000-000000000002",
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
  const user = userEvent.setup();
  await screen.findByRole("button", { name: "Open the Relative humidity chart" });
  await waitFor(() => expect(asked).toContain("payload_kind=environment"));
  expect(asked).toEqual(["payload_kind=environment"]);

  await user.click(screen.getByRole("button", { name: "Open the Relative humidity chart" }));
  const dialog = await screen.findByRole("dialog", { name: "Relative humidity" });
  // The dialog reads the dashboard's family query, cached, rather than asking for its channel alone. The test
  // client keeps nothing fresh (staleTime 0), so the dialog refetches that same query: only its scope is checked.
  expect(within(dialog).getAllByText("55 %")).not.toHaveLength(0);
  expect(new Set(asked)).toEqual(new Set(["payload_kind=environment"]));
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
    uuid: "20000000-0000-4000-8000-000000000002",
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
  expect(asked).toEqual(expect.arrayContaining(["traffic 7d", "links 7d"]));
  // No distance and no positions: neither the furthest neighbour nor the location history is drawn.
  expect(screen.queryByText("Furthest neighbour")).toBeNull();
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

  expect(await screen.findByText("Average of 2 channels, last 24 hours")).toBeTruthy();
  expect(screen.getByText("Range 3 · Flat value 1")).toBeTruthy();
  expect(screen.getByText("4")).toBeTruthy();
});

test("a card says its reading is out of the valid range, and the chart dialog says what that range is", async () => {
  at("2026-06-01T12:10:00Z");
  serve(device());
  server.use(
    http.get(`${API}/devices/${DEVICE_ID}/measurements`, () => HttpResponse.json([{ ...MEASUREMENT, valid_max: 20 }])),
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
  // An address from before the Status and Dashboard tabs became one.
  renderApp(`/console/devices/${DEVICE_ID}?tab=dashboard`);

  expect(await screen.findByText("Out of range")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Quality" })).toBeTruthy();
  await userEvent
    .setup({ advanceTimers: vi.advanceTimersByTime })
    .click(screen.getByRole("button", { name: "Open the Temperature chart" }));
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
