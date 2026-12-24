import { cx } from "@mtt/ui/utils/cx";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { kpiIconFor } from "@/components/kpi/kpi-icon";
import { kpiShellClass } from "@/components/kpi/kpi-shell";

export type KpiProps = {
  label: string;
  value: string;
  hint?: string;
  className?: string;
  icon?: RemixiconComponentType;
  action?: ReactNode;
  /** What is wrong with the figure, right under it. */
  status?: ReactNode;
  /** Shown after the label, e.g. a flag for a computed channel. */
  badge?: ReactNode;
  /** A small trend under the figure, e.g. a sparkline. */
  chart?: ReactNode;
};

export function Kpi({
  label,
  value,
  hint,
  className,
  icon: Icon = kpiIconFor(label),
  action,
  status,
  badge,
  chart,
}: KpiProps): ReactElement {
  return (
    <div className={cx(kpiShellClass, "min-h-24 gap-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
          <p className="min-w-0 truncate text-body-medium text-text-secondary">{label}</p>
          {badge}
        </div>
        {action}
      </div>
      <p className="min-w-0 text-title-2-medium wrap-break-word text-text-primary tabular-nums">{value}</p>
      {status}
      {hint ? <p className="text-caption-1-regular text-pretty text-text-tertiary">{hint}</p> : null}
      {chart}
    </div>
  );
}
