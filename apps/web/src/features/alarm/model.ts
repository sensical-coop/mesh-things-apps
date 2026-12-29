import type { Alarm, AlarmRule, DeviceRead } from "@mtt/contracts";
import type { ValueLimits } from "../../components/series/value-limits.ts";
import { shiftDay } from "../../lib/time.ts";
import { deviceTitle } from "../device/model.ts";

/** The alarms page's tabs, as its `tab` URL key names them. */
export const ALARM_TABS = ["history", "configured"] as const;

/** UTC days, both included. */
export type DaySpan = { start: string; stop: string };

/** The range of events to ask for, or null when the API keeps none of those days one by one any more. */
export function eventsRange(span: DaySpan | null, listedSince: string): { start: string; stop?: string } | null {
  if (!span) {
    return { start: "-30d" };
  }
  if (span.stop < listedSince) {
    return null;
  }
  const start = span.start < listedSince ? listedSince : span.start;
  return { start: `${start}T00:00:00Z`, stop: `${shiftDay(span.stop, 1)}T00:00:00Z` };
}

export type AlarmDetail =
  | { kind: "silence" | "gap"; seconds: number }
  | { kind: "received"; ratio: number }
  | { kind: "stuck" | "reading"; value: number }
  | { kind: "message" };

/** What an event's value means, which depends on its detector. Only the API's message can tell the others. */
export function alarmDetail({ detector, value }: Pick<Alarm, "detector" | "value">): AlarmDetail {
  if (value === null) {
    return { kind: "message" };
  }
  switch (detector) {
    case "absence":
      return { kind: "silence", seconds: value };
    case "completeness":
      // It sends the share of readings received, or the length of a gap in seconds, always over one.
      return value <= 1 ? { kind: "received", ratio: value } : { kind: "gap", seconds: value };
    case "flat_value":
      return { kind: "stuck", value };
    case "range":
      return { kind: "reading", value };
    default:
      return { kind: "message" };
  }
}

export type ConfiguredAlarm = { rule: AlarmRule; device: DeviceRead | undefined };

/** Every alarm set on a mesh, by device. */
export function configuredAlarms(
  rules: ReadonlyArray<AlarmRule>,
  devices: ReadonlyArray<DeviceRead>,
): Array<ConfiguredAlarm> {
  const byId = new Map(devices.map((device) => [device.uuid, device]));
  const titleOf = ({ device }: ConfiguredAlarm) => (device ? deviceTitle(device) : "");
  return rules
    .map((rule) => ({ rule, device: byId.get(rule.device_uuid) }))
    .sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
}

/** The tightest limits of a channel's active alarms: past them, at least one alerts. */
export function ruleLimits(rules: ReadonlyArray<AlarmRule>, channel: string): ValueLimits {
  const active = rules.filter((rule) => rule.channel === channel && rule.detector === "range" && rule.is_enabled);
  const mins = active.flatMap(({ valid_min }) => valid_min ?? []);
  const maxs = active.flatMap(({ valid_max }) => valid_max ?? []);
  return { min: mins.length ? Math.max(...mins) : null, max: maxs.length ? Math.min(...maxs) : null };
}

/** What the API accepts, in seconds. */
export const DURATION_LIMITS = { min: 60, max: 30 * 86_400 };

/** How long a new alarm waits: long enough for a silent device to have missed three messages. */
export function suggestedDuration(
  detector: string,
  device: Pick<DeviceRead, "publish_interval_seconds"> | undefined,
): number {
  if (detector === "flat_value") {
    return 12 * 3600;
  }
  const publishes = device?.publish_interval_seconds;
  return publishes ? Math.min(Math.ceil((publishes * 3) / 60) * 60, DURATION_LIMITS.max) : 3600;
}

export const DURATION_UNITS = { minutes: 60, hours: 3600, days: 86_400 };
export type DurationUnit = keyof typeof DURATION_UNITS;

/** A duration in the largest unit that divides it exactly, else in minutes to two decimals. */
export function splitDuration(seconds: number): { value: number; unit: DurationUnit } {
  const unit =
    (["days", "hours", "minutes"] as const).find((candidate) => seconds % DURATION_UNITS[candidate] === 0) ?? "minutes";
  return { value: Math.round((seconds / DURATION_UNITS[unit]) * 100) / 100, unit };
}
