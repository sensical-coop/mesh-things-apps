import type { DeviceRead, TelemetryVariantRead } from "@mtt/contracts";
import { isValidLngLat } from "@mtt/domain/device/Coordinate";
import { isSilent } from "@mtt/domain/shared/silence";
import { isOneOf } from "@/lib/is-one-of";

/** The device page's tabs, as its `tab` URL key names them. */
export const DEVICE_TABS = ["overview", "processing", "network"] as const;
export type DeviceTab = (typeof DEVICE_TABS)[number];

export type LngLat = { lng: number; lat: number };

export function deviceTitle(device: DeviceRead): string {
  return device.name?.trim() || device.label?.trim() || `Node ${device.node_id}`;
}

const KNOWN_DEVICE_ROLES = [
  "client",
  "client_mute",
  "client_hidden",
  "router",
  "router_client",
  "router_late",
  "repeater",
  "tracker",
  "sensor",
  "tak",
  "tak_tracker",
  "lost_and_found",
] as const;

export type DeviceRoleLabels = Record<(typeof KNOWN_DEVICE_ROLES)[number], string> & {
  gateway: string;
  node: string;
};

/** Sentence-cases a role the mesh sent that `labels` doesn't name. */
export function deviceRoleLabel(device: Pick<DeviceRead, "role" | "is_gateway">, labels: DeviceRoleLabels): string {
  const role = device.role?.trim();
  if (!role) {
    return device.is_gateway ? labels.gateway : labels.node;
  }
  const key = role.toLowerCase();
  if (isOneOf(KNOWN_DEVICE_ROLES, key)) {
    return labels[key];
  }
  const words = role.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** When the device was last heard; a discovered gateway counts from its discovery until its own packets arrive. */
export function deviceLastSeen(device: Pick<DeviceRead, "last_seen" | "discovered_at">): string | null {
  return device.last_seen ?? device.discovered_at ?? null;
}

/** `deviceLastSeen` in milliseconds, 0 when never heard, to sort and compare by. */
export function deviceHeardAt(device: Pick<DeviceRead, "last_seen" | "discovered_at">): number {
  return Date.parse(deviceLastSeen(device) ?? "") || 0;
}

/** The latest any of these devices was heard, or null when none has been. */
export function lastHeard(devices: Array<Pick<DeviceRead, "last_seen" | "discovered_at">>): string | null {
  return devices.map(deviceLastSeen).reduce((latest, seen) => {
    return seen && (!latest || Date.parse(seen) > Date.parse(latest)) ? seen : latest;
  }, null);
}

type Heard = Pick<DeviceRead, "last_seen" | "discovered_at" | "publish_interval_seconds">;

export const RADIO_FILTERS = ["all", "live", "silent"] as const;
export type RadioFilter = (typeof RADIO_FILTERS)[number];

/** A list of devices split by radio state, each the rows that filter shows. Blocked ones are in `all` only. */
export function byRadioState<T extends { state: DeviceState }>(rows: Array<T>): Record<RadioFilter, Array<T>> {
  return {
    all: rows,
    live: rows.filter((row) => row.state === "live"),
    silent: rows.filter((row) => row.state === "silent"),
  };
}

export type DeviceState = "live" | "silent" | "blocked";

/** Heard within its expected publish interval, or silent past it. Blocked devices are silent on purpose, so they count on neither side. */
export function deviceState(device: Heard & Pick<DeviceRead, "is_allowed">, now = Date.now()): DeviceState {
  if (!device.is_allowed) {
    return "blocked";
  }
  return heardState(deviceLastSeen(device), device.publish_interval_seconds, now);
}

/** The state of anything that should be heard every `intervalSeconds`. */
export function heardState(
  lastSeen: string | null,
  intervalSeconds: number | null | undefined,
  now = Date.now(),
): "live" | "silent" {
  return isSilent(lastSeen, intervalSeconds, now) ? "silent" : "live";
}

/** The order devices are listed and sorted in by state. */
export const STATE_ORDER: Record<DeviceState, number> = { silent: 0, live: 1, blocked: 2 };

/** The silent ones first, then the live, then the blocked; each from the most recently heard, so a fresh silence tops the list. */
export function silentFirst<T extends Heard & Pick<DeviceRead, "is_allowed">>(
  devices: Array<T>,
  now: number,
): Array<T> {
  return devices
    .map((device) => ({ device, order: STATE_ORDER[deviceState(device, now)], heard: deviceHeardAt(device) }))
    .sort((a, b) => a.order - b.order || b.heard - a.heard)
    .map(({ device }) => device);
}

/**
 * [longitude, latitude] of a device, or null when it has none. Nodes report
 * whatever their GPS says, so an out-of-range fix counts as no position
 * rather than reaching the map, which throws on it.
 */
export function devicePosition(device: Pick<DeviceRead, "latitude" | "longitude">): [number, number] | null {
  const { latitude, longitude } = device;
  if (latitude == null || longitude == null || !isValidLngLat(longitude, latitude)) {
    return null;
  }
  return [longitude, latitude];
}

/** What a telemetry variant is called; its payload kind when the catalog gives no name. */
export function variantTitle(variant: Pick<TelemetryVariantRead, "name" | "payload_kind">): string {
  return variant.name ?? variant.payload_kind;
}

/** How often a device reads a variant: its own setting, else the variant's default. */
export function readingInterval(
  device: Pick<DeviceRead, "reading_interval_seconds"> | undefined,
  variant: Pick<TelemetryVariantRead, "default_reading_interval_seconds"> | undefined,
): number | null {
  return device?.reading_interval_seconds ?? variant?.default_reading_interval_seconds ?? null;
}
