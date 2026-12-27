import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@/components/status-badge";
import { MESH_STATUSES } from "@/features/mesh/model";
import type { MeshStatus } from "@/features/mesh/model";
import { useFormatters } from "@/hooks/use-formatters";

export type MeshStatusLabelProps = {
  status: MeshStatus;
};

/** Green when it's storing data, grey when that can't be told or only the terms are missing, a warning when something needs doing soon, an error when it has stopped. */
export function MeshStatusLabel({ status }: MeshStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  if (status.kind === "hidden") {
    return <span className="text-text-tertiary">—</span>;
  }
  const { tone, label, title } = MESH_STATUSES[status.kind];
  return (
    <StatusBadge
      tone={tone}
      title={formatMessage(title, { when: status.kind === "renewSoon" ? formatWhen(status.expiresAt) : "" })}
    >
      {formatMessage(label)}
    </StatusBadge>
  );
}
