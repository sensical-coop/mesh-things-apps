import type { DevicePostprocessing } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type PostprocessingStateLabelProps = {
  postprocessing: Pick<DevicePostprocessing, "is_enabled" | "problems">;
};

/** Running, stopped, or stopped because something is missing. */
export function PostprocessingStateLabel({ postprocessing }: PostprocessingStateLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  if (postprocessing.is_enabled) {
    return (
      <StateLabel tone="success">
        {formatMessage({ id: "feature.postprocessing.state.running", defaultMessage: "Running" })}
      </StateLabel>
    );
  }
  return postprocessing.problems.length ? (
    <StateLabel tone="warning">
      {formatMessage({ id: "feature.postprocessing.state.incomplete", defaultMessage: "Needs setup" })}
    </StateLabel>
  ) : (
    <StateLabel>{formatMessage({ id: "feature.postprocessing.state.stopped", defaultMessage: "Stopped" })}</StateLabel>
  );
}
