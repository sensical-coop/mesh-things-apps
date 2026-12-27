import type { SourceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { BulkDialog } from "@/components/bulk-dialog";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";

export type BulkRestartDialogProps = {
  sources: Array<SourceRead>;
  onFinished: (failed: Array<SourceRead>) => void;
  onClose: () => void;
};

export function BulkRestartDialog({ sources, onFinished, onClose }: BulkRestartDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <BulkDialog
      title={formatMessage(
        {
          id: "feature.source.bulkRestart.title",
          defaultMessage: "{count, plural, one {Restart # source} other {Restart # sources}}",
        },
        { count: sources.length },
      )}
      description={formatMessage({
        id: "feature.source.bulkRestart.description",
        defaultMessage:
          "This reconnects each source and subscribes to its topic again, one after another. Messages sent during a source's restart, a few seconds at most, may be missed.",
      })}
      confirmLabel={formatMessage({ id: "feature.source.bulkRestart.confirm", defaultMessage: "Restart" })}
      items={sources}
      itemLabel={sourceTitle}
      send={(source) => sourceRepository.restartOne(source.id)}
      onFinished={onFinished}
      onClose={onClose}
    />
  );
}
