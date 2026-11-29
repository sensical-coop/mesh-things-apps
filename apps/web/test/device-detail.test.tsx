import type {
  DeviceMeasurement,
  DeviceQualityResponse,
  DeviceRead,
  DeviceTelemetryVariant,
  LatestReadingsResponse,
  Mesh,
  OwnerProfile,
} from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const MESH_ID = "10000000-0000-4000-8000-000000000001";
const DEVICE_ID = "20000000-0000-4000-8000-000000000001";
const VARIANT_ID = "30000000-0000-4000-8000-000000000001";
const MEASUREMENT_ID = "40000000-0000-4000-8000-000000000001";
const STAMP = "2026-01-01T00:00:00Z";

function device(overrides: Partial<DeviceRead> = {}): DeviceRead {
  return {
    uuid: DEVICE_ID,
    node_id: 123456,
    mesh_id: MESH_ID,
    label: null,
    is_gateway: false,
    is_allowed: true,
    latitude: null,
    longitude: null,
    location_overridden: false,
    name: "Rooftop",
    short_name: null,
    hardware_type: null,
    role: "sensor",
    nodeinfo_overridden: false,
    reading_interval_seconds: 300,
    publish_interval_seconds: 300,
    absence_detection_enabled: false,
    last_seen: "2026-06-01T12:00:00Z",
    discovered_at: null,
    protocol: "2.8",
    observed_protocol: null,
    observed_protocol_at: null,
    firmware_version: null,
    firmware_protocol: null,
    firmware_seen_at: null,
    region: null,
    modem_preset: null,
    protocol_mismatch: false,
    telemetry_variant_ids: [VARIANT_ID],
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

const MESH: Mesh = {
  id: MESH_ID,
  channel_id: "LongFast",
  label: null,
  owner_id: ME.id,
  is_public: false,
  source_id: null,
  terms_accepted_version: "mesh-1",
  terms_expires_at: null,
  paused_at: null,
  protocol: "2.8",
  protocol_status: "current",
  protocol_sunset: null,
  created_at: STAMP,
  updated_at: STAMP,
};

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

const LATEST: LatestReadingsResponse = { mesh_id: MESH_ID, node_id: 123456, readings: [] };
const QUALITY: DeviceQualityResponse = {
  mesh_id: MESH_ID,
  node_id: 123456,
  start: STAMP,
  stop: STAMP,
  points_ingested: 0,
  range_ratio: null,
  alarms_by_detector: {},
  channels: [],
};

const TRAFFIC = {
  mesh_id: MESH_ID,
  node_id: 123456,
  range: "7d",
  window: "1h",
  hourly_start: STAMP,
  packets: 0,
  receptions: 0,
  ports: [],
  points: [],
};
const TRACK = { mesh_id: MESH_ID, node_id: 123456, payload_kind: "device:position", series: [] };

/** Every route the device page calls on open; `dev` is what `GET /devices/{uuid}` answers. */
function serve(dev: DeviceRead, { me = ME, mesh = MESH }: { me?: OwnerProfile; mesh?: Mesh } = {}) {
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

/** Frozen clock the silence rule reads; the timers still advance so requests resolve. */
function at(iso: string) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(iso));
}

const OTHERS_MESH: Mesh = { ...MESH, owner_id: "00000000-0000-4000-8000-000000000002", is_public: true, source_id: undefined };

async function openSettings() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Edit settings" }));
  return { user, dialog: await screen.findByRole("dialog") };
}

/** Records the body of every PUT to the device. */
function captureDeviceUpdates(updated: DeviceRead = device()) {
  const sent: unknown[] = [];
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

  expect(await screen.findByText("Live")).toBeTruthy();
  expect(screen.queryByText("Silent")).toBeNull();
});

test("a device not heard for more than five publish intervals shows Silent", async () => {
  at("2026-06-01T12:30:00Z");
  serve(device({ last_seen: "2026-06-01T12:00:00Z", publish_interval_seconds: 300 }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText("Silent")).toBeTruthy();
});

test("a device never heard from is Silent, and a discovered gateway counts from its discovery", async () => {
  at("2026-06-01T12:10:00Z");
  serve(device({ last_seen: null, discovered_at: null }));
  const { unmount } = renderApp(`/console/devices/${DEVICE_ID}`);
  expect(await screen.findByText("Silent")).toBeTruthy();
  unmount();

  serve(device({ last_seen: null, discovered_at: "2026-06-01T12:05:00Z" }));
  renderApp(`/console/devices/${DEVICE_ID}`);
  expect(await screen.findByText("Live")).toBeTruthy();
});

test("a device on a newer firmware than any supported one warns that readings may be lost", async () => {
  serve(device({ protocol_mismatch: true, observed_protocol: "unsupported" }));
  renderApp(`/console/devices/${DEVICE_ID}`);

  expect(await screen.findByText(/newer than what Mesh Things can decode/)).toBeTruthy();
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

  expect(await screen.findByText(/firmware speaks Meshtastic 2\.7, older than its mesh's 2\.8/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Change mesh protocol" })).toBeNull();
});

test("a matching protocol shows no notice", async () => {
  at("2026-06-01T12:10:00Z");
  serve(device());
  renderApp(`/console/devices/${DEVICE_ID}`);

  await screen.findByText("Live");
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
  server.use(http.put(`${API}/devices/${DEVICE_ID}`, () => HttpResponse.json({ detail: "Device is archived." }, { status: 400 })));
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openSettings();

  await user.click(within(dialog).getByRole("button", { name: "Save settings" }));

  expect(await within(dialog).findByText(/Update failed\. Device is archived\./)).toBeTruthy();
});

async function openAlarms() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Alarms for Temperature" }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByRole("checkbox", { name: "Range" });
  return { user, dialog };
}

function captureMeasurementUpdates() {
  const sent: unknown[] = [];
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

test("a DRF 400 on saving alarms is shown in the dialog", async () => {
  serve(device());
  server.use(
    http.put(`${API}/devices/${DEVICE_ID}/measurements/${MEASUREMENT_ID}`, () =>
      HttpResponse.json({ valid_max: ["valid_max must be above valid_min."] }, { status: 400 }),
    ),
  );
  renderApp(`/console/devices/${DEVICE_ID}`);
  const { user, dialog } = await openAlarms();

  await user.type(within(dialog).getByLabelText("Min"), "50");
  await user.type(within(dialog).getByLabelText("Max"), "10");
  await user.click(within(dialog).getByRole("button", { name: "Save alarms" }));

  expect(await within(dialog).findByText("valid_max must be above valid_min.")).toBeTruthy();
  expect(within(dialog).getByText(/The alarm settings were not saved/)).toBeTruthy();
});
