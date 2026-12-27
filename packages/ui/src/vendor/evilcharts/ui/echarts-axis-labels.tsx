// Not upstream. ECharts glides the axis labels two scales share and swaps the rest at once; these fade that rest.
import type { Tick } from "@mtt/ui/vendor/evilcharts/ui/echarts-time-motion";
import { graphic, type EChartsType } from "echarts/core";

type AxisLabel = InstanceType<typeof graphic.Text>;

const LEAVE_DURATION = 240;
const ARRIVE_DURATION = 290;
const ARRIVE_DELAY = 120;

/** The axis labels on screen, by what they say and the tick they say it at. */
export function axisLabels(chart: EChartsType): Map<string, AxisLabel> {
  const labels = new Map<string, AxisLabel>();
  for (const root of chart.getZr().storage.getRoots()) {
    root.traverse((element) => {
      const { anid } = element as { anid?: string };
      if (anid?.startsWith("label_") && !element.ignore) {
        const label = element as AxisLabel;
        labels.set(`${anid} ${label.style.text}`, label);
      }
    });
  }
  return labels;
}

type ViewLabel = { formattedLabel: string; tick: { value: number } };

/** The ticks an axis settled on, without the labels ECharts left out for lack of room. */
export function restingTicks(chart: EChartsType, axis: "xAxis" | "yAxis"): Tick[] {
  // @ts-expect-error getModel is private in the ECharts typings but public at runtime.
  const labels: ViewLabel[] = chart.getModel().getComponent(axis, 0).axis.getViewLabels();
  const drawn = axisLabels(chart);
  const visible = labels.filter(({ formattedLabel, tick }) => drawn.has(`label_${tick.value} ${formattedLabel}`));
  // An axis that only carries gridlines draws no labels at all.
  return (visible.length ? visible : labels)
    .filter(({ formattedLabel }) => formattedLabel)
    .map(({ formattedLabel, tick }) => ({ value: tick.value, text: formattedLabel, opacity: 1 }));
}

/** Fades out the labels that `before` had and the chart no longer does, where they stood. */
export function fadeOldLabels(chart: EChartsType, before: Map<string, AxisLabel>) {
  const zr = chart.getZr();
  const after = axisLabels(chart);
  for (const [key, label] of before) {
    if (after.has(key)) continue;
    const [x, y] = label.transform?.slice(4) ?? [label.x, label.y];
    const ghost = new graphic.Text({ silent: true, z: 1, x, y, style: { ...label.style } });
    zr.add(ghost);
    ghost.animateTo(
      { style: { opacity: 0 } },
      { duration: LEAVE_DURATION, easing: "cubicOut", done: () => zr.remove(ghost) },
    );
  }
}

/** Fades in the labels that `before` did not have. */
export function fadeNewLabels(chart: EChartsType, before: Map<string, AxisLabel>) {
  for (const [key, label] of axisLabels(chart)) {
    if (before.has(key)) continue;
    label.attr("style", { opacity: 0 });
    label.animateTo(
      { style: { opacity: 1 } },
      { duration: ARRIVE_DURATION, delay: ARRIVE_DELAY, easing: "cubicOut" },
    );
  }
}
