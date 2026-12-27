import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type DeviceLocationSourceLabelProps = {
  overridden: boolean;
};

export function DeviceLocationSourceLabel({ overridden }: DeviceLocationSourceLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <span className="text-caption-1-regular text-text-secondary">
      {overridden
        ? formatMessage({ id: "feature.device.locationSource.manual", defaultMessage: "Set manually" })
        : formatMessage({ id: "feature.device.locationSource.node", defaultMessage: "Reported by the node" })}
    </span>
  );
}
