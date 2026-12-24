import type { Point } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { RiErrorWarningLine, RiWifiOffLine } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { ComputedLabel } from "@/components/computed-label";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { Sparkline } from "@/components/series/sparkline";
import { SkeletonBlock } from "@/components/skeleton-block";
import { useClock, useRelative } from "@/hooks/use-relative";
import type { ReadingStatus } from "./device-detail";

/**
 * One channel of the dashboard: its latest value and, when it has a chart, the trend over the dashboard's
 * range. The whole card opens the channel's detail; its alarm/archive action stays its own button.
 */
export function ChannelCard({
  label,
  value,
  hint,
  status,
  time,
  icon,
  computed,
  action,
  points,
  chartPending,
  rangeMs,
  windowMs,
  unit,
  onExpand,
}: {
  label: string;
  /** `undefined` while it loads. */
  value: string | undefined;
  hint?: ReactNode;
  /** What is wrong with the value, if anything. */
  status: ReadingStatus | null;
  /** When the channel was last heard. */
  time?: string;
  icon: RemixiconComponentType;
  computed: boolean;
  action?: ReactNode;
  points?: Array<Point>;
  chartPending: boolean;
  /** How far back the trend goes. */
  rangeMs: number;
  windowMs: number | null;
  /** Shown after each value in the sparkline's tooltip. */
  unit?: string | null;
  /** Absent for a channel without a chart: the card is then a plain figure. */
  onExpand?: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const when = useRelative(time ?? null);
  // A channel last heard before the range has no trend to wait for.
  const inRange = useClock(() => Boolean(time) && Date.now() - Date.parse(time ?? "") < rangeMs);
  const StatusIcon = status === "outOfRange" ? RiErrorWarningLine : RiWifiOffLine;
  const kpi = (
    <Kpi
      // The card is clicked through the button under it, so only the action takes the pointer.
      className={cx(
        "h-full",
        kpiPlateClass,
        onExpand && "pointer-events-none transition-colors group-hover:bg-background-secondary-hover",
      )}
      icon={icon}
      label={label}
      value={value}
      hint={hint}
      status={
        status ? (
          <p
            className={cx(
              "flex items-start gap-1.5 text-caption-1-medium text-pretty",
              // A channel silent for weeks is more likely gone than failing.
              status === "none" ? "text-text-secondary" : "text-status-rose-text",
            )}
          >
            <StatusIcon aria-hidden className="size-3.5 shrink-0" />
            {status === "outOfRange"
              ? formatMessage({ id: "page.devices.detail.reading.outOfRange", defaultMessage: "Out of range" })
              : status === "stale" && when
                ? formatMessage(
                    { id: "page.devices.detail.reading.stale", defaultMessage: "Last reading {when}" },
                    { when },
                  )
                : formatMessage({ id: "page.devices.detail.reading.none", defaultMessage: "No recent data" })}
          </p>
        ) : undefined
      }
      badge={computed ? <ComputedLabel /> : undefined}
      action={action ? <span className="pointer-events-auto relative z-10">{action}</span> : undefined}
      chart={
        points ? (
          <Sparkline points={points} label={label} windowMs={windowMs} unit={unit} className="h-16" />
        ) : chartPending && inRange ? (
          <SkeletonBlock className="h-16" />
        ) : undefined
      }
    />
  );
  if (!onExpand) {
    return kpi;
  }

  return (
    <div className="group relative h-full">
      <button
        type="button"
        onClick={onExpand}
        aria-label={formatMessage(
          { id: "page.devices.detail.dashboard.expand", defaultMessage: "Open the {label} chart" },
          { label },
        )}
        className="absolute inset-0 z-0 cursor-pointer rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      />
      {kpi}
    </div>
  );
}
