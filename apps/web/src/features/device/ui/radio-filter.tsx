import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SegmentedFilter } from "@/components/segmented-filter";
import { RADIO_FILTERS } from "../model";
import type { RadioFilter } from "../model";
import { useStateLabels } from "../use-device-labels";

export type DeviceRadioFilterProps = {
  /** The rows each option shows; undefined while they load. */
  byRadio: Record<RadioFilter, ReadonlyArray<unknown>> | undefined;
  value: RadioFilter;
  onChange: (value: RadioFilter) => void;
  floating?: boolean;
};

export function DeviceRadioFilter({ byRadio, value, onChange, floating }: DeviceRadioFilterProps): ReactElement {
  const { formatMessage } = useIntl();
  const labels = useStateLabels();
  return (
    <SegmentedFilter
      label={formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" })}
      options={RADIO_FILTERS}
      optionLabels={{
        all: formatMessage({ id: "page.meshes.detail.fleet.all", defaultMessage: "All" }),
        live: labels.live,
        silent: labels.silent,
      }}
      counts={byRadio && { all: byRadio.all.length, live: byRadio.live.length, silent: byRadio.silent.length }}
      value={value}
      onChange={onChange}
      floating={floating}
    />
  );
}
