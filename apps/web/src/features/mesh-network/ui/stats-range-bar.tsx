import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ToolbarSelect } from "@/components/toolbar-select";
import { MESH_STATS_RANGES } from "../model";
import type { MeshStatsRange } from "../model";
import { useStatsRange } from "../use-stats-range";

/** Opens a tab whose figures follow the range picker. */
export function StatsRangeBar({ title, description }: { title: string; description?: string }): ReactElement {
  const { formatMessage } = useIntl();
  const [range, setRange] = useStatsRange();
  const labels: Record<MeshStatsRange, string> = {
    "1h": formatMessage({ id: "page.meshes.detail.network.range.1h", defaultMessage: "Last hour" }),
    "24h": formatMessage({ id: "page.meshes.detail.network.range.24h", defaultMessage: "Last 24 hours" }),
    "7d": formatMessage({ id: "page.meshes.detail.network.range.7d", defaultMessage: "Last 7 days" }),
    "30d": formatMessage({ id: "page.meshes.detail.network.range.30d", defaultMessage: "Last 30 days" }),
  };
  return (
    <div className="flex flex-col gap-3 @2xl/page:flex-row @2xl/page:items-center @2xl/page:justify-between">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
        {description ? <p className="text-body-2-regular text-pretty text-text-secondary">{description}</p> : null}
      </div>
      <ToolbarSelect
        className="shrink-0"
        label={formatMessage({ id: "page.meshes.detail.network.rangeLabel", defaultMessage: "Range" })}
        items={MESH_STATS_RANGES.map((value) => ({ value, label: labels[value] }))}
        value={range}
        onChange={(value) => void setRange(value)}
      />
    </div>
  );
}
