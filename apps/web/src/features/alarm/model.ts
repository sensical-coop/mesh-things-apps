import type { Alarm, DeviceRead, MeshDetector } from "@mtt/contracts";
import { isChartableMeasurement } from "../../lib/measurement.ts";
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

export type ConfiguredAlarm = {
  id: string;
  deviceUuid: string;
  device: DeviceRead | undefined;
  /** The channel watched, or null for the whole device. */
  watched: MeshDetector | null;
  detectors: ReadonlyArray<string>;
};

/** Every alarm set on a mesh: its devices watched for silence, then its channels with a detector on. By device. */
export function configuredAlarms(
  watched: ReadonlyArray<MeshDetector>,
  devices: ReadonlyArray<DeviceRead>,
): Array<ConfiguredAlarm> {
  const byId = new Map(devices.map((device) => [device.uuid, device]));
  const titleOf = ({ device }: ConfiguredAlarm) => (device ? deviceTitle(device) : "");
  return [
    ...devices
      .filter((device) => device.absence_detection_enabled)
      .map((device) => ({ id: device.uuid, deviceUuid: device.uuid, device, watched: null, detectors: ["absence"] })),
    ...watched
      .filter((channel) => isChartableMeasurement(channel.measurement_type))
      .map((channel) => ({
        id: channel.id,
        deviceUuid: channel.device_uuid,
        device: byId.get(channel.device_uuid),
        watched: channel,
        detectors: channel.effective_detectors,
      })),
  ].sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
}
