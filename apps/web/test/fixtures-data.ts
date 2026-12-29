import type {
  AlarmRule,
  DataDeletion,
  DeviceMeasurement,
  DeviceRead,
  Export,
  Mesh,
  MeshStatsResponse,
  OperatorRequestAdmin,
  OwnerRead,
} from "@mtt/contracts";
import { http, HttpResponse } from "msw";
import { API, server } from "./server.ts";

/** Signs `me` in over `meshes`; `selfHosted` is an instance with no terms, where dialogs open without asking to accept them. */
export function serveConsole({
  me,
  meshes = [],
  selfHosted = false,
}: {
  me: OwnerRead;
  meshes?: Array<Mesh>;
  selfHosted?: boolean;
}) {
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/meshes`, () => HttpResponse.json(meshes)),
    ...(selfHosted
      ? [http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 }))]
      : []),
  );
}

export const MESH_ID = "10000000-0000-4000-8000-000000000001";
export const OTHER_MESH_ID = "10000000-0000-4000-8000-000000000002";
export const OWNER_ID = "00000000-0000-4000-8000-000000000001";
export const OTHER_OWNER_ID = "00000000-0000-4000-8000-000000000002";
export const STRANGER_ID = "00000000-0000-4000-8000-0000000000ff";

export function mesh(overrides: Partial<Mesh> = {}): Mesh {
  return {
    id: MESH_ID,
    channel_id: "LongFast",
    label: "Garden",
    owner_id: OWNER_ID,
    protocol_status: "current",
    protocol_sunset: null,
    device_count: 0,
    live_device_count: 0,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

/** The page of `devices` that a `/devices` request asks for. */
export function devicesPage(devices: Array<DeviceRead>, request: Request) {
  const params = new URL(request.url).searchParams;
  const offset = Number(params.get("offset"));
  return HttpResponse.json({
    count: devices.length,
    next: null,
    previous: null,
    results: devices.slice(offset, offset + Number(params.get("limit"))),
  });
}

export function device(overrides: Partial<DeviceRead> = {}): DeviceRead {
  return {
    uuid: "20000000-0000-4000-8000-000000000001",
    node_id: 101,
    mesh_id: MESH_ID,
    label: null,
    is_gateway: false,
    is_allowed: true,
    latitude: null,
    longitude: null,
    location_overridden: false,
    name: "Roof sensor",
    short_name: null,
    hardware_type: null,
    role: null,
    nodeinfo_overridden: false,
    reading_interval_seconds: null,
    publish_interval_seconds: null,
    last_seen: null,
    discovered_at: null,
    protocol: "2.7",
    observed_protocol: null,
    observed_protocol_at: null,
    firmware_version: null,
    firmware_protocol: null,
    firmware_seen_at: null,
    region: null,
    modem_preset: null,
    protocol_mismatch: false,
    telemetry_variant_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

/** A day of no traffic at all. */
export function meshStats(meshId: string, overrides: Partial<MeshStatsResponse> = {}): MeshStatsResponse {
  return {
    mesh_id: meshId,
    range: "24h",
    window: "15m",
    activity_window: "1h",
    hourly_start: "2026-01-01T00:00:00Z",
    generated_at: "2026-01-02T00:00:00Z",
    summary: {
      active_nodes: 0,
      bytes: 0,
      channel_utilization_mean: null,
      channel_utilization_peak: null,
      decoded_packets: 0,
      packets: 0,
      receptions: 0,
      receptions_per_packet: null,
      rejected_packets: 0,
    },
    traffic: [],
    airtime: [],
    nodes: [],
    gateways: [],
    hops: [],
    signal: { snr: [], rssi: [] },
    gateway_pairs: [],
    relays: [],
    activity: { nodes: [], gateways: [] },
    silences: [],
    ...overrides,
  };
}

export function exportRow(overrides: Partial<Export> = {}): Export {
  return {
    id: "30000000-0000-4000-8000-000000000001",
    mesh_id: MESH_ID,
    format: "csv",
    start: "2026-06-01",
    stop: "2026-06-03",
    node_ids: null,
    status: "ready",
    days_done: 3,
    days_total: 3,
    size: 2048,
    error: null,
    created_at: "2026-06-04T10:00:00Z",
    finished_at: "2026-06-04T10:01:00Z",
    expires_at: "2026-06-05T10:01:00Z",
    filename: "garden.zip",
    url: "http://files.test/garden.zip",
    ...overrides,
  };
}

export function operatorRequest(overrides: Partial<OperatorRequestAdmin> = {}): OperatorRequestAdmin {
  return {
    id: "40000000-0000-4000-8000-000000000001",
    reason: "Bridge the town broker",
    status: "pending",
    decision_note: "",
    decided_at: null,
    created_at: "2026-06-10T09:00:00Z",
    owner_id: STRANGER_ID,
    owner_name: "Ada",
    owner_email: "ada@example.test",
    decided_by_id: null,
    ...overrides,
  };
}

export function deletion(overrides: Partial<DataDeletion> = {}): DataDeletion {
  return {
    id: "60000000-0000-4000-8000-000000000001",
    mesh_id: MESH_ID,
    source_id: null,
    reason: "mesh_deleted",
    requested_by_id: null,
    requested_at: "2026-05-01T12:00:00Z",
    delete_after: "2026-06-02T12:00:00Z",
    data_until: null,
    status: "pending",
    attempts: 0,
    last_error: "",
    completed_at: null,
    ...overrides,
  };
}

export function measurement(channel: string): DeviceMeasurement {
  return {
    id: crypto.randomUUID(),
    telemetry_variant_id: "60000000-0000-4000-8000-000000000001",
    measurement_type: {
      id: crypto.randomUUID(),
      payload_kind: "environment",
      field_name: channel.slice(channel.indexOf(".") + 1),
      channel,
      origin: "measured",
      display_name: null,
      description: null,
      native_unit: "°C",
      quantity_kind: "physical_property",
      vocabulary_uri: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    produced_by: null,
    first_seen: "2026-01-01T00:00:00Z",
    last_seen: "2026-01-01T00:00:00Z",
  };
}

/** An active alarm of `deviceUuid` on `channel`, or on the whole device without one. */
export function alarmRule(deviceUuid: string, channel: string | null, overrides: Partial<AlarmRule> = {}): AlarmRule {
  return {
    id: crypto.randomUUID(),
    device_uuid: deviceUuid,
    channel,
    measurement_type: channel ? measurement(channel).measurement_type : null,
    detector: channel ? "range" : "absence",
    name: "",
    severity: "warning",
    is_enabled: true,
    valid_min: null,
    valid_max: null,
    duration_seconds: channel ? null : 3600,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
