import type { ReactElement } from "react";
import { useFormatters } from "@/hooks/use-formatters";

export type RelativeTimeProps = {
  /** `null` reads "Never seen". */
  iso: string | null;
};

/** How long ago, short enough for a list; the exact time is in the tooltip. */
export function RelativeTime({ iso }: RelativeTimeProps): ReactElement {
  const { formatLastSeen, formatWhen, toRelative } = useFormatters();
  if (!iso) {
    return <>{formatLastSeen(null)}</>;
  }
  return (
    <time dateTime={iso} title={formatWhen(iso)} className="whitespace-nowrap tabular-nums">
      {toRelative(iso) ?? formatWhen(iso)}
    </time>
  );
}
