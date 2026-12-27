// Not upstream. ECharts reads a chart with the pointer only; this walks the same readout with the keyboard.
import { useRef, useState, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type RefObject } from "react";
import type { EChartsType } from "echarts/core";

const BIG_STEP = 7;

type ReadoutOptions = {
  chartRef: RefObject<EChartsType | null>;
  label?: string; // names the plot; without it the chart takes no focus
  count: number;
  along: "x" | "y"; // the axis the points sit on
  valueAt: (index: number) => number; // where a point sits on that axis
  textAt: (index: number) => string; // what the readout says there
};

type GridModel = {
  getComponent: (
    type: "grid",
    index: number,
  ) => { coordinateSystem: { getRect: () => { x: number; y: number; width: number; height: number } } };
};

const within = (value: number, start: number, length: number) =>
  Math.min(Math.max(value, start + 1), start + length - 1);

/** Makes a plot one tab stop: arrows step a point, Shift by seven, Home and End jump, Escape lets go. */
export function useKeyboardReadout({
  chartRef,
  label,
  count,
  along,
  valueAt,
  textAt,
}: ReadoutOptions): HTMLAttributes<HTMLDivElement> {
  const [picked, setPicked] = useState(Number.POSITIVE_INFINITY); // starts on the newest point
  const isShown = useRef(false);

  if (!label || !count) return {};

  const index = Math.min(picked, count - 1);

  const show = (next: number) => {
    const chart = chartRef.current;
    if (!chart) return;
    setPicked(next);
    isShown.current = true;
    // @ts-expect-error getModel is private in the types; there is no public way to read the plot's place.
    const plot = (chart.getModel() as GridModel).getComponent("grid", 0).coordinateSystem.getRect();
    const at = chart.convertToPixel(along === "x" ? { xAxisIndex: 0 } : { yAxisIndex: 0 }, valueAt(next)) as number;
    // The pointer's own path through ECharts, so both draw the same cursor and tooltip.
    chart.getZr().handler.dispatch("mousemove", {
      zrX: along === "x" ? within(at, plot.x, plot.width) : plot.x + plot.width / 2,
      zrY: along === "y" ? within(at, plot.y, plot.height) : plot.y + plot.height / 2,
    });
  };

  const hide = () => {
    isShown.current = false;
    chartRef.current?.getZr().handler.dispatch("mouseout", {});
  };

  const steps: Record<string, number> = along === "x" ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };

  return {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-orientation": along === "x" ? "horizontal" : "vertical",
    "aria-valuemin": 1,
    "aria-valuemax": count,
    "aria-valuenow": index + 1,
    "aria-valuetext": textAt(index),
    onFocus: (event: FocusEvent<HTMLDivElement>) => {
      if (event.currentTarget.matches(":focus-visible")) show(index);
    },
    onBlur: () => {
      if (isShown.current) hide();
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" && isShown.current) {
        // The first Escape drops the readout, the next one closes the dialog around it.
        event.stopPropagation();
        hide();
        return;
      }
      const step = steps[event.key];
      let next: number;
      if (step) next = index + step * (event.shiftKey ? BIG_STEP : 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = count - 1;
      else return;
      event.preventDefault();
      show(Math.min(Math.max(next, 0), count - 1));
    },
  };
}
