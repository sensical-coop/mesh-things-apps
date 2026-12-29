import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useClock, useRelative } from "@/hooks/use-relative";
import { REFRESH_MS } from "@/lib/refresh";

/** `at` is a query's `dataUpdatedAt`, 0 before the first. */
export function RefreshedHint({ at }: { at: number }): ReactElement | null {
  const { formatMessage } = useIntl();
  const fresh = useClock(() => Date.now() - at < REFRESH_MS);
  const when = useRelative(at ? new Date(at).toISOString() : null);
  if (!at) {
    return null;
  }
  return (
    <span className="text-caption-1-regular whitespace-nowrap text-text-secondary">
      {fresh
        ? formatMessage({ id: "component.refreshed.now", defaultMessage: "Updated just now" })
        : formatMessage({ id: "component.refreshed.ago", defaultMessage: "Updated {when}" }, { when })}
    </span>
  );
}
