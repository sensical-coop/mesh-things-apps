import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { snrGrade, snrStrength } from "../model";
import { SNR_FILL, SNR_TONE } from "../snr-tone";
import { useRadioFormat } from "../use-radio-format";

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

/** One direction of a link: how good its signal is in a word, in dB and as a bar. `label` says which direction. */
export function SnrLevel({ label, snr, limit }: { label: string; snr: number | null; limit: number }): ReactElement {
  const { formatMessage } = useIntl();
  const radio = useRadioFormat();
  const grade = snr == null ? null : snrGrade(snr, limit);
  return (
    <span className="flex min-w-0 flex-col gap-1.5 text-caption-1-regular tabular-nums">
      <span className="flex items-baseline justify-between gap-2">
        <span className="sr-only">{label}</span>
        {snr == null || !grade ? (
          <span className="text-text-tertiary">
            {formatMessage({ id: "page.devices.detail.links.noData", defaultMessage: "No data" })}
          </span>
        ) : (
          <>
            <span className={cx("text-caption-1-medium", SNR_TONE[grade])}>
              {formatMessage(
                {
                  id: "page.devices.detail.links.grade",
                  defaultMessage: "{grade, select, good {Good} fair {Fair} other {Weak}}",
                },
                { grade },
              )}
            </span>
            <span className="text-text-secondary">{radio.snrDb(snr)}</span>
          </>
        )}
      </span>
      <SnrMeter snr={snr} limit={limit} className="h-1.5 w-full" />
    </span>
  );
}
