import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";

const TICK_MS = 30_000;

/** When the figures on a page that refreshes itself last arrived. `at` is a query's `dataUpdatedAt`, 0 before the first. */
export function RefreshedHint({ at }: { at: number }): ReactElement | null {
  const { formatMessage } = useIntl();
  const { toRelative } = useFormatters();
  // Without a tick, a page that stopped refreshing would go on saying "just now".
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  if (!at) {
    return null;
  }
  return (
    <span className="text-caption-1-regular text-text-secondary">
      {now - at < 60_000
        ? formatMessage({ id: "component.refreshed.now", defaultMessage: "Updated just now" })
        : formatMessage(
            { id: "component.refreshed.ago", defaultMessage: "Updated {when}" },
            { when: toRelative(new Date(at).toISOString()) },
          )}
    </span>
  );
}
