import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@/components/status-badge";

/** Live or Silent, already judged: a table row reads the same as the filter that shows it. */
export function LiveLabel({ live }: { live: boolean }): ReactElement {
  const { formatMessage } = useIntl();
  return live ? (
    <StatusBadge tone="success">
      {formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })}
    </StatusBadge>
  ) : (
    <StatusBadge tone="error">
      {formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
    </StatusBadge>
  );
}
