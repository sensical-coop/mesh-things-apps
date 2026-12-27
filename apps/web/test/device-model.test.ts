import assert from "node:assert/strict";
import { test } from "vitest";
import {
  deviceLastSeen,
  deviceState,
  devicePosition,
  deviceRoleLabel,
  deviceTitle,
  lastHeard,
  silentFirst,
} from "../src/features/device/model.ts";
import type { DeviceRoleLabels } from "../src/features/device/model.ts";
import { device as deviceFixture } from "./fixtures-data.ts";

const device = deviceFixture({
  uuid: "33333333-3333-4333-8333-333333333333",
  node_id: 1,
  mesh_id: "11111111-1111-4111-8111-111111111111",
  label: "Gateway",
  is_gateway: true,
  absence_detection_enabled: true,
  admin_keys_b64: [],
  name: "Hill GW",
  short_name: "HGW",
  hardware_type: "tbeam",
  role: "ROUTER",
  reading_interval_seconds: 300,
  publish_interval_seconds: 300,
  protocol: "2.8",
});

test("deviceTitle prefers the node name over a role-like label", () => {
  assert.equal(deviceTitle(device), "Hill GW");
});

test("deviceRoleLabel names a known role and sentence-cases any other", () => {
  const labels: DeviceRoleLabels = {
    client: "Client",
    client_mute: "Client mute",
    client_hidden: "Client hidden",
    router: "Router",
    router_client: "Router client",
    router_late: "Router late",
    repeater: "Repeater",
    tracker: "Tracker",
    sensor: "Sensor",
    tak: "TAK",
    tak_tracker: "TAK tracker",
    lost_and_found: "Lost and found",
    gateway: "Gateway",
    node: "Node",
  };
  assert.equal(deviceRoleLabel(device, labels), "Router");
  assert.equal(deviceRoleLabel({ role: "CLIENT_MUTE", is_gateway: false }, labels), "Client mute");
  assert.equal(deviceRoleLabel({ role: "NEW_ROLE", is_gateway: false }, labels), "New role");
  assert.equal(deviceRoleLabel({ role: null, is_gateway: true }, labels), "Gateway");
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

test("silentFirst puts the latest silence on top and the live devices last", () => {
  const seen = (name: string, last_seen: string | null) => ({ ...device, name, last_seen, discovered_at: null });
  const now = Date.parse("2026-01-02T12:00:00Z");
  const sorted = silentFirst(
    [
      seen("live", "2026-01-02T11:55:00Z"),
      seen("never", null),
      seen("liveLatest", "2026-01-02T11:59:00Z"),
      seen("longSilent", "2026-01-01T00:00:00Z"),
      seen("justSilent", "2026-01-02T11:00:00Z"),
    ],
    now,
  );
  assert.deepEqual(
    sorted.map((row) => row.name),
    ["justSilent", "longSilent", "never", "liveLatest", "live"],
  );
});

test("lastHeard takes the latest instant whatever its offset, and a discovery when nothing was heard", () => {
  const none = { last_seen: null, discovered_at: null };
  assert.equal(lastHeard([]), null);
  assert.equal(lastHeard([none]), null);
  assert.equal(
    lastHeard([
      none,
      { last_seen: "2026-01-02T12:30:00+02:00", discovered_at: null },
      { last_seen: null, discovered_at: "2026-01-02T11:00:00Z" },
    ]),
    "2026-01-02T11:00:00Z",
  );
});

test("deviceState keeps a blocked device out of live and silent, and silentFirst puts it last", () => {
  const now = Date.parse("2026-01-02T12:00:00Z");
  const seen = (name: string, last_seen: string | null, is_allowed = true) => ({
    ...device,
    name,
    last_seen,
    is_allowed,
    discovered_at: null,
  });
  const blocked = seen("blocked", "2026-01-02T11:59:00Z", false);
  assert.equal(deviceState(blocked, now), "blocked");
  assert.equal(deviceState(seen("live", "2026-01-02T11:59:00Z"), now), "live");
  assert.equal(deviceState(seen("never", null), now), "silent");
  assert.deepEqual(
    silentFirst([blocked, seen("live", "2026-01-02T11:59:00Z"), seen("never", null)], now).map((row) => row.name),
    ["never", "live", "blocked"],
  );
});
