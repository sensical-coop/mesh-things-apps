import type { MeshStatsResponse } from "@mtt/contracts";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SegmentedFilter } from "@/components/segmented-filter";
import { fillSignalBuckets } from "../model";
import { HistogramPanel } from "./histogram-panel";

type Measure = keyof MeshStatsResponse["signal"];

const MEASURES = ["snr", "rssi"] as const satisfies ReadonlyArray<Measure>;
// The API's bucket sizes (`SIGNAL_STEPS` in the backend's mesh_stats).
const SCALE: Record<Measure, { step: number; unit: string }> = {
  snr: { step: 2.5, unit: "dB" },
  rssi: { step: 10, unit: "dBm" },
};

/** How strong the gateways hear the nodes. SNR and RSSI measure the same receptions in different units, so one at a time. */
export function SignalPanel({ signal }: { signal: MeshStatsResponse["signal"] }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const [measure, setMeasure] = useState<Measure>("snr");
  const { step, unit } = SCALE[measure];
  const title = formatMessage({ id: "page.meshes.detail.network.signal.title", defaultMessage: "Signal" });

  return (
    <HistogramPanel
      title={title}
      hint={
        measure === "snr"
          ? formatMessage({
              id: "page.meshes.detail.network.snr.description",
              defaultMessage: "Receptions over the air (every 2.5 dB).",
            })
          : formatMessage({
              id: "page.meshes.detail.network.rssi.description",
              defaultMessage: "Receptions over the air (every 10 dBm).",
            })
      }
      action={
        <SegmentedFilter
          label={title}
          options={MEASURES}
          optionLabels={{
            snr: formatMessage({ id: "page.meshes.detail.network.snr.title", defaultMessage: "SNR" }),
            rssi: formatMessage({ id: "page.meshes.detail.network.rssi.title", defaultMessage: "RSSI" }),
          }}
          value={measure}
          onChange={setMeasure}
        />
      }
      valueLabel={formatMessage({ id: "page.meshes.detail.network.signal.value", defaultMessage: "Receptions" })}
      // A bucket is its lower bound; the tick shows it, the label names the whole step.
      columns={fillSignalBuckets(signal[measure], step).map((row) => ({
        key: String(row.bucket),
        tick: formatNumber(row.bucket),
        label: formatMessage(
          { id: "page.meshes.detail.network.signal.range", defaultMessage: "{from} to {to} {unit}" },
          { from: formatNumber(row.bucket), to: formatNumber(row.bucket + step), unit },
        ),
        value: row.receptions,
      }))}
    />
  );
}
