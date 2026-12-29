import type { ReactElement } from "react";
import { FormattedMessage } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";

export type SilenceWarningProps = {
  /** How long the silence that alerts lasts. */
  silenceSeconds: number;
  publishSeconds: number;
};

/** For a silence alarm shorter than the wait between two messages. */
export function SilenceWarning({ silenceSeconds, publishSeconds }: SilenceWarningProps): ReactElement {
  const { formatSecondsAsHms } = useFormatters();
  return (
    <p role="status" className="text-caption-1-regular text-status-yellow-text">
      <FormattedMessage
        id="feature.alarm.silenceWarning"
        defaultMessage="This device publishes every {publish}, so an alarm after {silence} of silence would go off between two normal messages."
        values={{ publish: formatSecondsAsHms(publishSeconds), silence: formatSecondsAsHms(silenceSeconds) }}
      />
    </p>
  );
}
