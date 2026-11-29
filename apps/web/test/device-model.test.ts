import assert from "node:assert/strict";
import { test } from "vitest";
import type { DeviceRead } from "@mtt/contracts";
import {
  deviceLastSeen,
  devicePosition,
  deviceRoleLabel,
  deviceTitle,
} from "../src/features/device/model.ts";

const device = {
  uuid: "33333333-3333-4333-8333-333333333333",
  node_id: 1,
  mesh_id: "11111111-1111-4111-8111-111111111111",
  label: "Gateway",
  is_gateway: true,
  is_allowed: true,
  absence_detection_enabled: true,
  admin_keys_b64: [],
  latitude: null,
  longitude: null,
  location_overridden: false,
  name: "Hill GW",
  short_name: "HGW",
  hardware_type: "tbeam",
  role: "ROUTER",
  nodeinfo_overridden: false,
  reading_interval_seconds: 300,
  publish_interval_seconds: 300,
  telemetry_variant_ids: [],
  last_seen: null,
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
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
} satisfies DeviceRead;

test("deviceTitle prefers the node name over a role-like label", () => {
  assert.equal(deviceTitle(device), "Hill GW");
});

test("deviceRoleLabel sentence-cases the mesh role", () => {
  assert.equal(deviceRoleLabel(device), "Router");
  assert.equal(deviceRoleLabel({ role: "CLIENT_MUTE", is_gateway: false }), "Client mute");
  assert.equal(deviceRoleLabel({ role: null, is_gateway: true }), "Gateway");
});

test("deviceLastSeen falls back to discovery until the gateway's own packets arrive", () => {
  const discovered = { ...device, discovered_at: "2026-01-02T00:00:00Z" };
  assert.equal(deviceLastSeen(discovered), "2026-01-02T00:00:00Z");
  assert.equal(deviceLastSeen({ ...discovered, last_seen: "2026-01-03T00:00:00Z" }), "2026-01-03T00:00:00Z");
  assert.equal(deviceLastSeen(device), null);
});

test("devicePosition drops missing and out-of-range coordinates", () => {
  assert.deepEqual(devicePosition({ latitude: 41.38, longitude: 2.17 }), [2.17, 41.38]);
  assert.equal(devicePosition({ latitude: null, longitude: 2.17 }), null);
  assert.equal(devicePosition({ latitude: 413_851_000, longitude: 21_734_000 }), null);
  assert.equal(devicePosition({ latitude: 41.38, longitude: 190 }), null);
  assert.equal(devicePosition({ latitude: Number.NaN, longitude: 2.17 }), null);
});
