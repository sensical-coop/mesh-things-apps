import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** Marks a channel a blueprint derives, rather than one the device reports. */
export function ComputedLabel(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <span className="shrink-0 text-caption-1-regular text-text-tertiary">
      {formatMessage({ id: "common.computedFlag", defaultMessage: "Computed" })}
    </span>
  );
}
