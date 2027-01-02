import type { SinkCredentials } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { CodeBlock } from "@/components/code-block";
import { Modal } from "@/components/modal";
import { consumerCommand, sinkTitle } from "@/features/sink/model";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type SinkCredentialsDialogProps = {
  /** The response that carries the password: from creating the sink or rotating its credentials. */
  credentials: SinkCredentials;
  /** Rotation also disconnected the consumers, so the copy says so. */
  rotated: boolean;
  onClose: () => void;
};

/** The one time the consumer's password is shown. Closing loses it; rotating issues a new one. */
export function SinkCredentialsDialog({ credentials, rotated, onClose }: SinkCredentialsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const details = [
    `broker:   ${credentials.broker}`,
    `username: ${credentials.username}`,
    `password: ${credentials.password}`,
    `topic:    ${credentials.topic_filter}`,
  ].join("\n");

  return (
    <Modal
      size="wide"
      title={formatMessage(
        { id: "feature.sink.credentials.title", defaultMessage: "Credentials for {sink}" },
        { sink: sinkTitle(credentials) },
      )}
      description={
        rotated
          ? formatMessage({
              id: "feature.sink.credentials.rotatedDescription",
              defaultMessage: "The old password no longer works. Copy the new one now. It won't be shown again.",
            })
          : formatMessage({
              id: "feature.sink.credentials.description",
              defaultMessage: "Copy the password now. It won't be shown again.",
            })
      }
      onClose={onClose}
    >
      <div className="flex min-w-0 flex-col gap-5">
        <CodeBlock
          code={details}
          label={formatMessage({ id: "feature.sink.credentials.detailsLabel", defaultMessage: "the credentials" })}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-body-medium text-text-primary">
            {formatMessage({ id: "feature.sink.credentials.tryIt", defaultMessage: "Try it from a terminal" })}
          </p>
          <CodeBlock
            code={consumerCommand(credentials)}
            label={formatMessage({
              id: "feature.sink.credentials.commandLabel",
              defaultMessage: "the mosquitto_sub command",
            })}
          />
        </div>
        <div className={dialogActionsClass}>
          <Button type="button" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.sink.credentials.done", defaultMessage: "I've saved them" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
