import { DetectorEnum } from "@mtt/contracts";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { useDetectorName } from "@/hooks/use-detector-name";
import type { FilterSpec } from "@/hooks/use-smart-filters";

/** What both alarm tables are filtered by. */
export type AlarmFilterRow = {
  deviceName: string;
  /** As shown: a channel's name or, for the whole device, what stands in for it. */
  channelName: string;
  detectors: ReadonlyArray<string>;
};

/** The same filters on both alarm tables, under the same URL keys, so a filter stays on from one tab to the other. */
export function useAlarmFilterSpecs(): Array<FilterSpec<AlarmFilterRow>> {
  const { formatMessage } = useIntl();
  const detectorName = useDetectorName();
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
        read: (row) => row.detectors,
        options: ["absence", ...DetectorEnum.options].map((name) => ({ value: name, label: detectorName(name) })),
      },
    ],
    [formatMessage, detectorName],
  );
}
