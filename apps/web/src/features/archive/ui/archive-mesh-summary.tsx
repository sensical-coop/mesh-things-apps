import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type ArchiveMeshSummaryProps = {
  devices: number;
  archived: number;
};

/** How many of the chosen mesh's devices are stored; the files frame below has what's stored so far. */
export function ArchiveMeshSummary({ devices, archived }: ArchiveMeshSummaryProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <p className="text-body-regular text-text-secondary tabular-nums">
      {formatMessage(
        {
          id: "feature.archive.summary.devices",
          defaultMessage: "{archived, number} of {devices, number} devices in S3",
        },
        { archived, devices },
      )}
    </p>
  );
}
