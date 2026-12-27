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

/** The latest any of these devices was heard, or null when none has been. */
export function lastHeard(devices: Array<Pick<DeviceRead, "last_seen" | "discovered_at">>): string | null {
  return devices.map(deviceLastSeen).reduce((latest, seen) => {
    return seen && (!latest || Date.parse(seen) > Date.parse(latest)) ? seen : latest;
  }, null);
}

type Heard = Pick<DeviceRead, "last_seen" | "discovered_at" | "publish_interval_seconds">;

export const RADIO_FILTERS = ["all", "live", "silent"] as const;
export type RadioFilter = (typeof RADIO_FILTERS)[number];

/** A list of devices split by radio state, each the rows that filter shows. */
export function byRadioState<T extends { live: boolean }>(rows: Array<T>): Record<RadioFilter, Array<T>> {
  return { all: rows, live: rows.filter((row) => row.live), silent: rows.filter((row) => !row.live) };
}

/** Heard within its expected publish interval: the opposite of the Silent badge. */
export function isDeviceLive(device: Heard, now = Date.now()): boolean {
  return !isSilent(deviceLastSeen(device), device.publish_interval_seconds, now);
}

export type DeviceState = "live" | "silent" | "blocked";

/** Blocked devices are silent on purpose, so they count on neither side. */
export function deviceState(device: Heard & Pick<DeviceRead, "is_allowed">, now: number): DeviceState {
  if (!device.is_allowed) {
    return "blocked";
  }
  return isDeviceLive(device, now) ? "live" : "silent";
}

/** The silent ones first, then the live; each from the most recently heard, so a fresh silence tops the list. */
export function silentFirst<T extends Heard>(devices: Array<T>, now: number): Array<T> {
  return devices
    .map((device) => ({
      device,
      live: Number(isDeviceLive(device, now)),
      heard: Date.parse(deviceLastSeen(device) ?? "") || 0,
    }))
    .sort((a, b) => a.live - b.live || b.heard - a.heard)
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

/** How often a device reads a variant: its own setting, else the variant's default. */
export function readingInterval(
  device: Pick<DeviceRead, "reading_interval_seconds"> | undefined,
  variant: Pick<TelemetryVariantRead, "default_reading_interval_seconds"> | undefined,
): number | null {
  return device?.reading_interval_seconds ?? variant?.default_reading_interval_seconds ?? null;
}
