import { AlarmSeverityEnum, DetectorEnum } from "@mtt/contracts";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { useSeverityName } from "@/features/alarm/use-severity-name";
import { useDetectorName } from "@/hooks/use-detector-name";
import type { FilterSpec } from "@/hooks/use-smart-filters";

/** What both alarm tables are filtered by. */
export type AlarmFilterRow = {
  deviceName: string;
  /** As shown: a channel's name or, for the whole device, what stands in for it. */
  channelName: string;
  detector: string;
  /** Null for an alarm from before rules had one. */
  severity: string | null;
};

/** The same filters on both alarm tables, under the same URL keys, so a filter stays on from one tab to the other. */
export function useAlarmFilterSpecs(): Array<FilterSpec<AlarmFilterRow>> {
  const { formatMessage } = useIntl();
  const detectorName = useDetectorName();
  const severityName = useSeverityName();
  return useMemo(
    () => [
      {
        key: "device",
        label: formatMessage({ id: "page.alarms.list.columns.device", defaultMessage: "Device" }),
        type: "text",
        read: (row) => row.deviceName,
      },
      {
        key: "channel",
        label: formatMessage({ id: "page.alarms.list.columns.channel", defaultMessage: "Channel" }),
        type: "text",
        read: (row) => row.channelName,
      },
      {
        key: "detector",
        label: formatMessage({ id: "page.alarms.list.columns.detector", defaultMessage: "Detector" }),
        type: "multiselect",
        read: (row) => [row.detector],
        options: DetectorEnum.options.map((name) => ({ value: name, label: detectorName(name) })),
      },
      {
        key: "severity",
        label: formatMessage({ id: "page.alarms.list.columns.severity", defaultMessage: "Severity" }),
        type: "multiselect",
        read: (row) => (row.severity ? [row.severity] : []),
        options: AlarmSeverityEnum.options.map((name) => ({ value: name, label: severityName(name) })),
      },
    ],
    [formatMessage, detectorName, severityName],
  );
}
