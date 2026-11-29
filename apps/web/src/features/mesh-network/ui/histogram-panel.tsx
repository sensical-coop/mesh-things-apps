import type { RemixiconComponentType } from "@remixicon/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/components/ui/tooltip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";

export type HistogramColumn = {
  key: string;
  /** Under the column; kept short (a lower bound, a hop count). */
  tick: string;
  /** The whole bucket, for the tooltip and screen readers. */
  label: string;
  value: number;
};

// Past this many columns the counts over the bars would collide; they stay in the tooltip.
const MAX_LABELLED_COLUMNS = 12;
// Ticks under at most this many columns, so each one keeps its room.
const MAX_TICKS = 7;

/** Counts per bucket as columns, every bucket in order so empty ones show as gaps. */
export function HistogramPanel({
  icon,
  title,
  hint,
  columns,
}: {
  icon: RemixiconComponentType;
  title: string;
  hint: string;
  columns: HistogramColumn[];
}): ReactElement {
  const { formatNumber } = useIntl();
  const max = Math.max(...columns.map((column) => column.value), 1);
  const tickEvery = Math.ceil(columns.length / MAX_TICKS);
  const labelled = columns.length <= MAX_LABELLED_COLUMNS;

  return (
    <KpiPanel icon={icon} label={title} hint={hint} className="bg-background-secondary-default">
      <div className="oa-arrive flex flex-col gap-1.5">
        <ol aria-label={title} className="grid h-40 auto-cols-fr grid-flow-col gap-1 border-b border-separator-border">
          {columns.map((column) => {
            const height = `${(column.value / max) * 100}%`;
            const text = `${column.label}: ${formatNumber(column.value)}`;
            return (
              <li key={column.key} className="relative mt-5 min-w-0">
                <span className="sr-only">{text}</span>
                {labelled && column.value ? (
                  <span
                    aria-hidden
                    className="absolute left-1/2 -translate-x-1/2 pb-0.5 text-caption-2-regular whitespace-nowrap text-text-tertiary tabular-nums"
                    style={{ bottom: height }}
                  >
                    {formatNumber(column.value, { notation: "compact" })}
                  </span>
                ) : null}
                <Tooltip>
                  {/* The whole column height triggers it, so short bars are easy to hover. */}
                  <TooltipTrigger delay={0} render={<div aria-hidden className="group absolute inset-0" />}>
                    <div
                      className="absolute inset-x-0 bottom-0 rounded-t-sm bg-accent-500 transition-opacity group-hover:opacity-80"
                      style={{ height }}
                    />
                  </TooltipTrigger>
                  <TooltipContent sideOffset={6}>{text}</TooltipContent>
                </Tooltip>
              </li>
            );
          })}
        </ol>
        <div aria-hidden className="grid auto-cols-fr grid-flow-col gap-1">
          {columns.map((column, index) => (
            // Centered flex lets a tick spill into its unlabelled neighbours instead of truncating.
            <span key={column.key} className="flex min-w-0 justify-center text-caption-2-regular whitespace-nowrap text-text-tertiary tabular-nums">
              {index % tickEvery === 0 ? column.tick : ""}
            </span>
          ))}
        </div>
      </div>
    </KpiPanel>
  );
}
