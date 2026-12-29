import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { snrGrade, snrStrength } from "../model";
import { SNR_FILL } from "../snr-tone";

/** A bar from the edge of decoding to a strong signal, in the colour of its grade; an empty track with no SNR. */
export function SnrMeter({
  snr,
  limit,
  className,
}: {
  snr: number | null;
  limit: number;
  className?: string;
}): ReactElement {
  return (
    <span className={cx("block overflow-hidden rounded-full bg-separator-border", className)} aria-hidden>
      {snr == null ? null : (
        <span
          className={cx("block h-full w-(--fill) min-w-1 rounded-full", SNR_FILL[snrGrade(snr, limit)])}
          style={{ "--fill": `${Math.round(snrStrength(snr, limit) * 100)}%` }}
        />
      )}
    </span>
  );
}
