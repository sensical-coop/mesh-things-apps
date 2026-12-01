import type { SinkCredentials, SinkRead, SourceRead } from "@mtt/contracts";

import { OWNER_ID } from "./fixtures-data.ts";

const STAMP = "2026-01-01T00:00:00Z";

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
