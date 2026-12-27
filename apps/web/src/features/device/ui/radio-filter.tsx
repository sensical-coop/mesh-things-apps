import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SegmentedFilter } from "@/components/segmented-filter";
import { RADIO_FILTERS } from "../model";
import type { RadioFilter } from "../model";
import { useLiveLabels } from "../use-device-labels";

export type DeviceRadioFilterProps = {
  counts: Record<RadioFilter, number> | undefined;
  value: RadioFilter;
  onChange: (value: RadioFilter) => void;
  floating?: boolean;
};

export function DeviceRadioFilter({ counts, value, onChange, floating }: DeviceRadioFilterProps): ReactElement {
  const { formatMessage } = useIntl();
  const labels = useLiveLabels();
  return (
    <SegmentedFilter
      label={formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" })}
      options={RADIO_FILTERS}
      optionLabels={{
        all: formatMessage({ id: "page.meshes.detail.fleet.all", defaultMessage: "All" }),
        ...labels,
      }}
      counts={counts}
      value={value}
      onChange={onChange}
      floating={floating}
    />
  );
}
