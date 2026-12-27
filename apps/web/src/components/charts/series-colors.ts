/** Series drawn on their own in the traffic charts; the rest sum into one "other". */
export const TOP_SERIES = 5;
/** Shared by every traffic chart, so the busiest packet type has the same colour in each. */
export const SERIES_COLORS = ["chart-1", "chart-4", "chart-3", "chart-5", "chart-2"].map(
  (token) => `var(--color-${token})`,
);
/** Not `chart-neutral`, which is too close to the background in the dark theme to see. */
export const OTHER_SERIES_COLOR = "var(--color-neutral-500)";
