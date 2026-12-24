import { useLocale } from "@mtt/features/locale/use-locale";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { useFormatters } from "@/hooks/use-formatters";
import { useRelative } from "@/hooks/use-relative";
import { formatWhenZoned } from "@/lib/format";

export type RelativeTimeProps = {
  /** `null` reads "Never seen". */
  iso: string | null;
  className?: string;
};

/** How long ago, short enough for a list; the exact time and its zone are in the tooltip. */
export function RelativeTime({ iso, className }: RelativeTimeProps): ReactElement {
  const { formatWhen } = useFormatters();
  const [locale] = useLocale();
  const relative = useRelative(iso);
  if (!iso) {
    return <>{formatWhen(null)}</>;
  }
  return (
    <time
      dateTime={iso}
      title={formatWhenZoned(iso, locale)}
      className={cx("whitespace-nowrap tabular-nums", className)}
    >
      {relative}
    </time>
  );
}
