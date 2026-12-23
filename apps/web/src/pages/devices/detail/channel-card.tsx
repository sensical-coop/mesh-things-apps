import type { Point } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { ComputedFlag } from "@/components/computed-flag";
import { Kpi } from "@/components/kpi/kpi";
import { Sparkline } from "@/components/series/sparkline";

/**
 * One channel of the dashboard: its latest value and, when it has a chart, the trend over the dashboard's
 * range. The whole card opens the channel's detail; its alarm/archive action stays its own button.
 */
export function ChannelCard({
  label,
  value,
  hint,
  icon,
  computed,
  action,
  points,
  windowMs,
  unit,
  onExpand,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: RemixiconComponentType;
  computed: boolean;
  action?: ReactNode;
  points?: Array<Point>;
  windowMs: number | null;
  /** Shown after each value in the sparkline's tooltip. */
  unit?: string | null;
  /** Absent for a channel without a chart: the card is then a plain figure. */
  onExpand?: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const kpi = (
    <Kpi
      // The card is clicked through the button under it, so only the action takes the pointer.
      className={cx(
        "h-full bg-background-secondary-default",
        onExpand && "pointer-events-none transition-colors group-hover:bg-background-secondary-hover",
      )}
      icon={icon}
      label={label}
      value={value}
      hint={hint}
      badge={computed ? <ComputedFlag /> : undefined}
      action={action ? <span className="pointer-events-auto relative z-10">{action}</span> : undefined}
      chart={
        points ? (
          <Sparkline points={points} label={label} windowMs={windowMs} unit={unit} className="h-16 w-full" />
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
