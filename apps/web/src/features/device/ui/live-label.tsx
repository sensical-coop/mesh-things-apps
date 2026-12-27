import type { ReactElement } from "react";
import { StatusBadge } from "@/components/status-badge";
import { useLiveLabels } from "../use-device-labels";

/** Live or Silent, already judged: a table row reads the same as the filter that shows it. */
export function LiveLabel({ live }: { live: boolean }): ReactElement {
  const labels = useLiveLabels();
  return live ? (
    <StatusBadge tone="success">{labels.live}</StatusBadge>
  ) : (
    <StatusBadge tone="error">{labels.silent}</StatusBadge>
  );
}
