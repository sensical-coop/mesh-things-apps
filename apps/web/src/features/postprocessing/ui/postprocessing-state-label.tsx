import type { DevicePostprocessing } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@/components/status-badge";

export type PostprocessingStateLabelProps = {
  postprocessing: Pick<DevicePostprocessing, "is_enabled" | "problems">;
};

/** Running, stopped, or stopped because something is missing. */
export function PostprocessingStateLabel({ postprocessing }: PostprocessingStateLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  if (postprocessing.is_enabled) {
    return (
      <StatusBadge tone="success">
        {formatMessage({ id: "feature.postprocessing.state.running", defaultMessage: "Running" })}
      </StatusBadge>
    );
  }
  return postprocessing.problems.length ? (
    <StatusBadge tone="warning">
      {formatMessage({ id: "feature.postprocessing.state.incomplete", defaultMessage: "Needs setup" })}
    </StatusBadge>
  ) : (
    <StatusBadge>
      {formatMessage({ id: "feature.postprocessing.state.stopped", defaultMessage: "Stopped" })}
    </StatusBadge>
  );
}
