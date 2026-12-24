import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SegmentedFilter } from "@/components/segmented-filter";
import { RADIO_FILTERS } from "../model";
import type { RadioFilter } from "../model";

export type DeviceRadioFilterProps = {
  counts: Record<RadioFilter, number> | undefined;
  value: RadioFilter;
  onChange: (value: RadioFilter) => void;
};

/** All, live or silent, for a table of devices. */
export function DeviceRadioFilter({ counts, value, onChange }: DeviceRadioFilterProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <SegmentedFilter
      label={formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" })}
      options={RADIO_FILTERS}
      optionLabels={{
        all: formatMessage({ id: "page.meshes.detail.fleet.all", defaultMessage: "All" }),
        live: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }),
        silent: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
      }}
      counts={counts}
      value={value}
      onChange={onChange}
    />
  );
}
