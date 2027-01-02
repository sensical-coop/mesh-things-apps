import type { GatewayBroker, Mesh } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { CopyValue } from "@/components/copy-value";
import { DialogPresence } from "@/components/dialog-presence";
import { ErrorCopy } from "@/components/error-copy";
import { LoadError } from "@/components/load-error";
import { SkeletonBlock } from "@/components/skeleton-block";
import { useGatewayBrokerQuery, useSharedGatewayBrokerQuery } from "@/features/mesh/queries";
import { meshRepository } from "@/features/mesh/repository";
import { ReplaceGatewayPasswordDialog } from "@/features/mesh/ui/replace-gateway-password-dialog";
import { withReason } from "@/lib/api-errors";
import { isNotFoundError } from "@/lib/not-found";
import { strong } from "@/lib/rich-text";

/** The MQTT settings of a mesh's gateways, with a button to create the mesh's login while it has none. */
export function GatewayLogin({ mesh }: { mesh: Mesh }): ReactElement {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const [replacing, setReplacing] = useState(false);
  const broker = useGatewayBrokerQuery(mesh.id);
  const create = useMutation({
    ...meshRepository.createGatewayBroker(),
    onSuccess: (login) => queryClient.setQueryData(meshRepository.gatewayBrokerKey(mesh.id), login),
  });
  // An instance may offer one login to every gateway and none for each mesh.
  const noneForMeshes = isNotFoundError(create.error);
  const shared = useSharedGatewayBrokerQuery(noneForMeshes);

  if (broker.data) {
    return (
      <>
        <MqttSettings broker={broker.data} />
        <Button type="button" size="xs" variant="secondary" className="self-start" onClick={() => setReplacing(true)}>
          {formatMessage({ id: "feature.mesh.gatewayLogin.replace", defaultMessage: "Replace password" })}
        </Button>
        <DialogPresence>
          {replacing ? <ReplaceGatewayPasswordDialog mesh={mesh} onClose={() => setReplacing(false)} /> : null}
        </DialogPresence>
      </>
    );
  }
  if (shared.data) {
    return <MqttSettings broker={shared.data} />;
  }
  if (isNotFoundError(shared.error)) {
    return (
      <p>
        {formatMessage({
          id: "feature.mesh.gatewayLogin.noBroker",
          defaultMessage: "This instance has no broker for gateways. Ask its administrator.",
        })}
      </p>
    );
  }
  if (broker.isPending || (noneForMeshes && shared.isPending)) {
    return <SkeletonBlock className="h-44" />;
  }
  const failed = isNotFoundError(broker.error) ? shared : broker;
  if (failed.error) {
    return (
      <LoadError query={failed}>
        {formatMessage({
          id: "feature.mesh.gatewayLogin.loadError",
          defaultMessage: "We couldn't load the broker credentials.",
        })}
      </LoadError>
    );
  }
  return (
    <>
      <p>
        {formatMessage({
          id: "feature.mesh.gatewayLogin.none",
          defaultMessage: "All the gateways of a mesh share the same credentials, which can only publish.",
        })}{" "}
        {mesh.device_count > 0
          ? formatMessage({
              id: "feature.mesh.gatewayLogin.connected",
              defaultMessage: "Gateways that are already connected keep working.",
            })
          : null}
      </p>
      {create.error && !noneForMeshes ? (
        <ErrorCopy>
          {withReason(
            formatMessage({
              id: "feature.mesh.gatewayLogin.createError",
              defaultMessage: "We couldn't create the credentials. Try again.",
            }),
            create.error,
          )}
        </ErrorCopy>
      ) : null}
      <Button
        type="button"
        size="xs"
        className="self-start"
        disabled={create.isPending}
        onClick={() => create.mutate({ meshId: mesh.id })}
      >
        {create.isPending
          ? formatMessage({ id: "feature.mesh.gatewayLogin.creating", defaultMessage: "Creating credentials" })
          : formatMessage({ id: "feature.mesh.gatewayLogin.create", defaultMessage: "Create credentials" })}
      </Button>
    </>
  );
}

function MqttSettings({ broker }: { broker: GatewayBroker }): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <>
      <p>
        {broker.tls
          ? formatMessage(
              {
                id: "feature.mesh.gatewayLogin.settingsTls",
                defaultMessage:
                  "Turn on <strong>MQTT</strong>, <strong>Encryption</strong> and <strong>TLS</strong>. Leave <strong>JSON</strong> off.",
              },
              { strong },
            )
          : formatMessage(
              {
                id: "feature.mesh.gatewayLogin.settings",
                defaultMessage:
                  "Turn on <strong>MQTT</strong> and <strong>Encryption</strong>. Leave <strong>TLS</strong> and <strong>JSON</strong> off.",
              },
              { strong },
            )}
      </p>
      <dl className="oa-squircle-inset flex flex-col divide-y divide-separator-border bg-background-secondary-default">
        <CopyValue
          label={formatMessage({ id: "feature.mesh.gatewayLogin.address", defaultMessage: "Address" })}
          value={`${broker.host}:${broker.port}`}
        />
        <CopyValue
          label={formatMessage({ id: "feature.mesh.gatewayLogin.username", defaultMessage: "Username" })}
          value={broker.username}
        />
        <CopyValue
          label={formatMessage({ id: "feature.mesh.gatewayLogin.password", defaultMessage: "Password" })}
          value={broker.password}
          secret
        />
      </dl>
    </>
  );
}
