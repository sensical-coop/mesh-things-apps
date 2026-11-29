import type { DeviceRead, Mesh, SinkCredentials, SinkRead, SourceRead } from "@mtt/contracts";

const STAMP = "2026-01-01T00:00:00Z";

export const OWNER_ID = "00000000-0000-4000-8000-000000000001";

export function source(overrides: Partial<SourceRead> = {}): SourceRead {
  return {
    id: "10000000-0000-4000-8000-000000000001",
    label: "Valencia bridge",
    server: "mqtt.example.org:1883",
    ssl: true,
    username: null,
    topic: "msh/EU_868/#",
    qos: 1,
    created_by_id: OWNER_ID,
    created_at: STAMP,
    updated_at: STAMP,
    status: "connected",
    paused_at: null,
    terms_accepted_version: "source-2026-09",
    terms_expires_at: null,
    ...overrides,
  };
}

export function mesh(overrides: Partial<Mesh> = {}): Mesh {
  return {
    id: "20000000-0000-4000-8000-000000000001",
    channel_id: "LongFast",
    label: null,
    owner_id: OWNER_ID,
    source_id: null,
    protocol: "2.7",
    protocol_status: "current",
    protocol_sunset: null,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

export function device(overrides: Partial<DeviceRead> = {}): DeviceRead {
  return {
    uuid: "30000000-0000-4000-8000-000000000001",
    node_id: 1,
    mesh_id: "20000000-0000-4000-8000-000000000001",
    label: null,
    is_gateway: false,
    is_allowed: true,
    latitude: null,
    longitude: null,
    location_overridden: false,
    name: null,
    short_name: null,
    hardware_type: null,
    role: null,
    nodeinfo_overridden: false,
    reading_interval_seconds: null,
    publish_interval_seconds: null,
    absence_detection_enabled: false,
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
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

export function sink(overrides: Partial<SinkRead> = {}): SinkRead {
  return {
    id: "40000000-0000-4000-8000-000000000001",
    label: "Partner dashboard",
    streams: ["decoded"],
    mesh_ids: [],
    device_ids: [],
    broker: "broker.example.org:8883",
    username: "sink-1",
    topic_filter: "sinks/sink-1/#",
    connections: 0,
    paused_at: null,
    terms_accepted_version: "sink-2026-09",
    terms_expires_at: null,
    created_by_id: OWNER_ID,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

export function sinkCredentials(overrides: Partial<SinkCredentials> = {}): SinkCredentials {
  return { ...sink(), password: "s3cret-password", ...overrides };
}
