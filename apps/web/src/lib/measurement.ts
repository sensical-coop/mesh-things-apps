import { DERIVED_PREFIX } from "@mtt/domain/blueprint/refs";
import {
  RiAlarmWarningLine,
  RiBatteryChargeLine,
  RiCheckboxCircleLine,
  RiCloudy2Line,
  RiDashboard3Line,
  RiDropLine,
  RiFlashlightLine,
  RiMistLine,
  RiPercentLine,
  RiPieChart2Line,
  RiPulseLine,
  RiTempHotLine,
  RiWaterPercentLine,
  RiWifiLine,
  RiWindyLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";

// Measured and derived channels are shown across Status, Dashboard, and
// Alarms; quality channels (e.g. quality.completeness_ratio) are diagnostics
// about the pipeline itself, not device readings, so they're excluded
// everywhere a measurement list is displayed.
export function isChartableMeasurement(type: { origin: string; channel: string }): boolean {
  return type.origin === "measured" || isDerivedMeasurement(type);
}

/** A postprocessing output. The registry gives these origin "computed", like quality metrics. */
export function isDerivedMeasurement(type: { channel: string }): boolean {
  return type.channel.startsWith(DERIVED_PREFIX);
}

/** A channel's field, as the latest-reading cards show it: `environment_metrics.temperature` → `temperature`. */
export function channelShortName(channel: string): string {
  return channel.slice(channel.lastIndexOf(".") + 1) || channel;
}

const channelIconRules: Array<[string, RemixiconComponentType]> = [
  ["dew", RiDropLine],
  ["temp", RiTempHotLine],
  ["humid", RiWaterPercentLine],
  ["press", RiDashboard3Line],
  ["baro", RiDashboard3Line],
  ["battery", RiBatteryChargeLine],
  ["volt", RiFlashlightLine],
  ["rssi", RiWifiLine],
  ["snr", RiWifiLine],
  ["signal", RiWifiLine],
  ["iaq", RiMistLine],
  ["voc", RiMistLine],
  ["co2", RiMistLine],
  ["pm", RiCloudy2Line],
  ["dust", RiCloudy2Line],
  ["wind", RiWindyLine],
  ["plausib", RiCheckboxCircleLine],
  ["complete", RiPieChart2Line],
  ["alarm", RiAlarmWarningLine],
  ["ratio", RiPercentLine],
];

/** The icon of a channel's card, chosen from the raw channel name so it reads the same in every language. */
export function channelIcon(channel: string): RemixiconComponentType {
  const name = channel.toLowerCase();
  return channelIconRules.find(([needle]) => name.includes(needle))?.[1] ?? RiPulseLine;
}
