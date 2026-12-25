import type { SinkRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type SinkStatusLabelProps = {
  sink: Pick<SinkRead, "paused_at">;
};

/** Paused when its terms lapsed: nothing is sent and consumers are refused until renewed. */
export function SinkStatusLabel({ sink }: SinkStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return sink.paused_at ? (
    <StateLabel tone="warning">
      {formatMessage({ id: "feature.sink.status.paused", defaultMessage: "Paused" })}
    </StateLabel>
  ) : (
    <StateLabel tone="success">
      {formatMessage({ id: "feature.sink.status.sending", defaultMessage: "Sending" })}
    </StateLabel>
  );
}
