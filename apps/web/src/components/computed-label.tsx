import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export function ComputedLabel(): ReactElement {
  const { formatMessage } = useIntl();
  return <StateLabel>{formatMessage({ id: "common.computedFlag", defaultMessage: "Computed" })}</StateLabel>;
}
