import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ToolbarSelect } from "@/components/toolbar-select";
import { CHART_AGG_OPTIONS, availableResolutions } from "./chart-resolution";
import type { ChartAgg } from "./chart-resolution";

export function DeviceChartResolutionPicker({
  spanMs,
  resolution,
  onResolutionChange,
  agg,
  onAggChange,
}: {
  spanMs: number;
  resolution: string;
  onResolutionChange: (value: string) => void;
  agg: ChartAgg;
  onAggChange: (value: ChartAgg) => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const itemOf = <V extends string>(option: { value: V; messageId: string; label: string }) => ({
    value: option.value,
    label: formatMessage({ id: option.messageId, defaultMessage: option.label }),
  });

  return (
    <div className="flex items-center gap-2">
      <ToolbarSelect
        label={formatMessage({
          id: "page.devices.detail.chartResolution.resolutionLabel",
          defaultMessage: "Resolution",
        })}
        items={availableResolutions(spanMs).map(itemOf)}
        value={resolution}
        onChange={onResolutionChange}
      />
      <ToolbarSelect
        label={formatMessage({ id: "page.devices.detail.chartResolution.aggLabel", defaultMessage: "Aggregation" })}
        items={CHART_AGG_OPTIONS.map(itemOf)}
        value={agg}
        onChange={onAggChange}
      />
    </div>
  );
}
