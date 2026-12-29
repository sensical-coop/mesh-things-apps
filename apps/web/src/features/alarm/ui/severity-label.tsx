import type { ReactElement } from "react";
import { StateLabel } from "@/components/state-label";
import { useSeverityName } from "@/features/alarm/use-severity-name";

export function SeverityLabel({ severity }: { severity: string }): ReactElement {
  const severityName = useSeverityName();
  return <StateLabel tone={severity === "critical" ? "error" : "warning"}>{severityName(severity)}</StateLabel>;
}
