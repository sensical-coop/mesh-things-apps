import type { ReactElement } from "react";
import { StatusBadge } from "@/components/status-badge";
import { useSourceStatus } from "@/features/source/use-source-status";

export type SourceStatusLabelProps = {
  status: string;
};

export function SourceStatusLabel({ status }: SourceStatusLabelProps): ReactElement {
  const shown = useSourceStatus(status);
  return <StatusBadge tone={shown.tone}>{shown.label}</StatusBadge>;
}
