import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

/** Whether everyone sees a mesh or blueprint, or only its owner. */
export function AccessLabel({ isPublic }: { isPublic: boolean }): ReactElement {
  const { formatMessage } = useIntl();
  return isPublic ? (
    <StateLabel tone="public">{formatMessage({ id: "common.access.public", defaultMessage: "Public" })}</StateLabel>
  ) : (
    <StateLabel tone="private">{formatMessage({ id: "common.access.private", defaultMessage: "Private" })}</StateLabel>
  );
}
