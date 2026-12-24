import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

/** Marks a channel a blueprint derives, rather than one the device reports. */
export function ComputedLabel(): ReactElement {
  const { formatMessage } = useIntl();
  return <StateLabel>{formatMessage({ id: "common.computedFlag", defaultMessage: "Computed" })}</StateLabel>;
}
