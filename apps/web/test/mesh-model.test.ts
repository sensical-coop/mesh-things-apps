import type { DeviceRead } from "@mtt/contracts";
import assert from "node:assert/strict";
import { test } from "vitest";
import { meshAttention, meshTitle } from "../src/features/mesh/model.ts";
import { device as deviceFixture } from "./fixtures-data.ts";

test("meshTitle falls back to the channel id", () => {
  assert.equal(meshTitle({ label: "  ", channel_id: "LongFast" }), "LongFast");
  assert.equal(meshTitle({ label: "Hill", channel_id: "LongFast" }), "Hill");
});

test("meshTermsStanding: only a default-broker mesh the caller may see has mesh terms", async () => {
  const { meshTermsStanding } = await import("../src/features/mesh/model.ts");
  const now = new Date("2026-09-26T00:00:00Z");
  const own = { source_id: null, terms_accepted_version: "meshes-2026-09", terms_expires_at: "2027-09-26T00:00:00Z", paused_at: null };
  assert.equal(meshTermsStanding(own, "meshes-2026-09", now), "ok");
  assert.equal(meshTermsStanding({ ...own, paused_at: "2026-09-20T00:00:00Z" }, "meshes-2026-09", now), "lapsed");
  assert.equal(meshTermsStanding({ ...own, terms_accepted_version: null }, "meshes-2026-09", now), "none");
  // On a source, the source's terms apply.
  assert.equal(meshTermsStanding({ ...own, source_id: "src" }, "meshes-2026-09", now), null);
  // Someone else's mesh: the API hides the fields.
  assert.equal(meshTermsStanding({ source_id: null }, "meshes-2026-09", now), null);
});

test("meshStatus covers every state the Status column shows", async () => {
  const { meshStatus } = await import("../src/features/mesh/model.ts");
  const now = new Date("2026-09-26T00:00:00Z");
  const ctx = { termsEnforced: true, currentTermsVersion: "meshes-2026-09", sourceStatus: undefined, now };
  const own = { source_id: null, terms_accepted_version: "meshes-2026-09", terms_expires_at: "2027-09-26T00:00:00Z", paused_at: null };
  const kind = (mesh: object, extra: object = {}) => meshStatus({ ...own, ...mesh }, { ...ctx, ...extra }).kind;

  assert.equal(kind({}), "active");
  assert.equal(kind({ terms_expires_at: "2026-10-10T00:00:00Z" }), "renewSoon");
  assert.equal(kind({ terms_accepted_version: "meshes-2025-01" }), "termsChanged");
  assert.equal(kind({ terms_accepted_version: null }), "termsNotAccepted");
  assert.equal(kind({ paused_at: "2026-09-20T00:00:00Z" }), "scheduledForDeletion");
  // Past expiry counts as lapsed even before the lifecycle pass pauses it.
  assert.equal(kind({ terms_expires_at: "2026-09-25T00:00:00Z" }), "scheduledForDeletion");
  // On a source, the source's state decides.
  assert.equal(kind({ source_id: "s" }, { sourceStatus: "connected" }), "active");
  assert.equal(kind({ source_id: "s" }, { sourceStatus: "paused" }), "sourcePaused");
  assert.equal(kind({ source_id: "s" }, { sourceStatus: "disconnected" }), "sourceDisconnected");
  assert.equal(kind({ source_id: "s" }, { sourceStatus: "unknown" }), "sourceUnknown");
  assert.equal(kind({ source_id: "s" }), "sourceUnknown");
  // A lite instance asks for no terms: nothing to renew or accept.
  assert.equal(kind({ terms_accepted_version: null }, { termsEnforced: false }), "active");
  // Someone else's mesh: the API hides its state.
  assert.equal(meshStatus({ source_id: undefined }, ctx).kind, "hidden");
});

test("the Status column sorts the most urgent first", async () => {
  const { MESH_STATUS_RANK } = await import("../src/features/mesh/model.ts");
  const order = Object.entries(MESH_STATUS_RANK).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  assert.deepEqual(order.slice(0, 2), ["scheduledForDeletion", "sourcePaused"]);
  assert.deepEqual(order.slice(-2), ["active", "hidden"]);
});

test("meshAttention names what wants a look", () => {
  const now = Date.parse("2026-09-26T12:00:00Z");
  const device = (uuid: string, extra: Partial<DeviceRead> = {}) =>
    deviceFixture({
      uuid,
      modem_preset: "LONG_FAST",
      publish_interval_seconds: 300,
      last_seen: "2026-09-26T11:59:00Z",
      ...extra,
    });
  const attention = meshAttention(
    [
      device("ok"),
      device("gone-long", { last_seen: "2026-09-20T00:00:00Z" }),
      device("never-heard", { last_seen: null }),
      device("quiet-earlier", { last_seen: "2026-09-26T02:00:00Z" }),
      device("quiet-recent", { last_seen: "2026-09-26T10:00:00Z" }),
      device("gateway-down", { is_gateway: true, last_seen: "2026-09-20T00:00:00Z" }),
      device("blocked", { is_allowed: false, last_seen: null }),
      device("mismatch", { protocol_mismatch: true }),
      device("preset", { modem_preset: "MEDIUM_FAST" }),
    ],
    now,
  );
  const uuids = (list: DeviceRead[]) => list.map((d) => d.uuid);

  // A silent gateway is down however long ago it went; a node only counts as news within the day.
  assert.deepEqual(uuids(attention.gatewaysDown), ["gateway-down"]);
  assert.deepEqual(uuids(attention.wentQuiet), ["quiet-recent", "quiet-earlier"]);
  // Long gone and never heard; a blocked device is listed as blocked, not again as silent.
  assert.equal(attention.longSilent, 2);
  assert.deepEqual(uuids(attention.blocked), ["blocked"]);
  assert.deepEqual(uuids(attention.mismatched), ["mismatch"]);
  assert.deepEqual(uuids(attention.offPreset), ["preset"]);
  assert.equal(attention.usualPreset, "LONG_FAST");
  // An even split has no majority preset to stray from.
  assert.deepEqual(meshAttention([device("a"), device("b", { modem_preset: "SHORT_FAST" })], now).offPreset, []);
});
