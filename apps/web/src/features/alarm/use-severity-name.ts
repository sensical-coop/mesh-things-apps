import { useCallback } from "react";
import { defineMessages, useIntl } from "react-intl";
import { humanize } from "@/lib/format";

const NAMES = defineMessages({
  critical: { id: "feature.alarm.severity.critical", defaultMessage: "Critical" },
  warning: { id: "feature.alarm.severity.warning", defaultMessage: "Warning" },
});

export function useSeverityName(): (severity: string) => string {
  const { formatMessage } = useIntl();
  return useCallback(
    (severity) =>
      Object.hasOwn(NAMES, severity) ? formatMessage(NAMES[severity as keyof typeof NAMES]) : humanize(severity),
    [formatMessage],
  );
}
