import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { SNR_FILL } from "../snr-tone";
import { useSnrGradeLabels } from "../use-snr-grade-labels";

/** What the colour of a link says, over the map's bottom edge and clear of its controls. */
export function SnrLegend({ limit }: { limit: number }): ReactElement {
  const labels = useSnrGradeLabels(limit);
  return (
    <div className="pointer-events-none absolute inset-s-4 inset-e-16 bottom-14 z-10 flex font-sans @2xl:bottom-4">
      <ul className="oa-squircle flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 bg-background-primary-default/90 px-3 py-1.5 shadow-card backdrop-blur-sm">
        {(["good", "fair", "weak"] as const).map((grade) => (
          <li key={grade} className="flex items-center gap-1.5 text-caption-1-medium text-text-primary tabular-nums">
            <span className={cx("h-1 w-3 rounded-full", SNR_FILL[grade])} aria-hidden />
            {labels[grade]}
          </li>
        ))}
      </ul>
    </div>
  );
}
