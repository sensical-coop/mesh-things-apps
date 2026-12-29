import type { ApiKey } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { apiKeyRepository } from "@/features/api-key/repository";

export function RevokeApiKeyDialog({ apiKey, onClose }: { apiKey: ApiKey; onClose: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const revoke = useMutation({ ...apiKeyRepository.destroy(), onSuccess: onClose });

  return (
    <ConfirmDialog
      danger
      title={formatMessage(
        { id: "feature.apiKey.revokeDialog.title", defaultMessage: "Revoke {name}" },
        { name: apiKey.name },
      )}
      description={formatMessage({
        id: "feature.apiKey.revokeDialog.description",
        defaultMessage: "Whatever uses this key stops working straight away. This can't be undone.",
      })}
      confirmLabel={formatMessage({ id: "feature.apiKey.revoke", defaultMessage: "Revoke key" })}
      pendingLabel={formatMessage({ id: "feature.apiKey.revokeDialog.pending", defaultMessage: "Revoking" })}
      pending={revoke.isPending}
      error={
        revoke.error
          ? formatMessage({
              id: "feature.apiKey.revokeDialog.error",
              defaultMessage: "The key was not revoked and still works. Try again.",
            })
          : undefined
      }
      onConfirm={() => revoke.mutate({ keyId: apiKey.id })}
      onClose={onClose}
    />
  );
}
