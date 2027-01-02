import type { Mesh } from "@mtt/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { meshTitle } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";
import { withReason } from "@/lib/api-errors";

export function ReplaceGatewayPasswordDialog({ mesh, onClose }: { mesh: Mesh; onClose: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const queryKey = meshRepository.gatewayBrokerKey(mesh.id);
  const replace = useMutation({
    ...meshRepository.createGatewayBroker(),
    onSuccess: (login) => {
      queryClient.setQueryData(queryKey, login);
      onClose();
    },
    // The broker can fail after the password has changed, so the one on screen may be the old one.
    onError: () => void queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.mesh.gatewayLogin.replace", defaultMessage: "Replace password" })}
      description={formatMessage(
        {
          id: "feature.mesh.replaceGatewayPassword.description",
          defaultMessage: "The gateways of {mesh} are disconnected until you enter the new password on each one.",
        },
        { mesh: meshTitle(mesh) },
      )}
      confirmLabel={formatMessage({ id: "feature.mesh.gatewayLogin.replace", defaultMessage: "Replace password" })}
      pendingLabel={formatMessage({
        id: "feature.mesh.replaceGatewayPassword.replacing",
        defaultMessage: "Replacing password",
      })}
      pending={replace.isPending}
      error={
        replace.error
          ? withReason(
              formatMessage({
                id: "feature.mesh.replaceGatewayPassword.error",
                defaultMessage: "We couldn't finish replacing the password.",
              }),
              replace.error,
            )
          : null
      }
      onConfirm={() => replace.mutate({ meshId: mesh.id })}
      onClose={onClose}
    />
  );
}
