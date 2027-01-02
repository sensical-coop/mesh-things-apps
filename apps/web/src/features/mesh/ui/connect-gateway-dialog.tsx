import type { Mesh } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@/components/modal";
import { NewTabLink } from "@/components/new-tab-link";
import { GatewayLogin } from "@/features/mesh/ui/gateway-login";
import { dialogActionsClass, formActionsClass } from "@/lib/dialog-actions";
import { inlineLinkClass } from "@/lib/link-class";
import { strong } from "@/lib/rich-text";
import { routes } from "@/router";

export type ConnectGatewayDialogProps = {
  mesh: Mesh;
  /** Opens the form that adds a gateway by its node ID. */
  onAddManually: () => void;
  onClose: () => void;
};

/** What to set on a node for it to send the mesh's packets to our broker. The guide explains the reasons. */
export function ConnectGatewayDialog({ mesh, onAddManually, onClose }: ConnectGatewayDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Modal
      title={formatMessage({ id: "feature.mesh.connectGateway.title", defaultMessage: "Connect a gateway" })}
      description={formatMessage({
        id: "feature.mesh.connectGateway.description",
        defaultMessage: "Enter these settings in the Meshtastic app, on the node that will be the gateway.",
      })}
      onClose={onClose}
    >
      <ol className="flex min-w-0 flex-col gap-5 [counter-reset:step]">
        <Step title={formatMessage({ id: "feature.mesh.connectGateway.network", defaultMessage: "Network" })}>
          <p>
            {formatMessage({
              id: "feature.mesh.connectGateway.networkText",
              defaultMessage: "Connect it to the internet over Wi-Fi or Ethernet.",
            })}
          </p>
        </Step>
        <Step title={formatMessage({ id: "feature.mesh.connectGateway.mqtt", defaultMessage: "MQTT module" })}>
          <GatewayLogin mesh={mesh} />
        </Step>
        <Step title={formatMessage({ id: "feature.mesh.connectGateway.channel", defaultMessage: "Channel" })}>
          <p>
            {formatMessage(
              {
                id: "feature.mesh.connectGateway.channelText",
                defaultMessage: "Turn on <strong>Uplink enabled</strong> in {channel}.",
              },
              { channel: strong(mesh.channel_id), strong },
            )}
          </p>
        </Step>
        <Step title={formatMessage({ id: "feature.mesh.connectGateway.lora", defaultMessage: "LoRa" })}>
          <p>
            {formatMessage(
              {
                id: "feature.mesh.connectGateway.loraText",
                defaultMessage:
                  "Turn on <strong>OK to MQTT</strong>, on this node and on every other node of the mesh.",
              },
              { strong },
            )}
          </p>
        </Step>
      </ol>
      <p className="text-body-regular text-text-secondary">
        {mesh.discover_gateways
          ? formatMessage({
              id: "feature.mesh.connectGateway.result",
              defaultMessage: "Data from the gateway will be discovered automatically.",
            })
          : formatMessage({
              id: "feature.mesh.connectGateway.addManually",
              defaultMessage: "This mesh doesn't add gateways automatically.",
            })}
      </p>
      <div className={cx(dialogActionsClass, "sm:items-center sm:justify-between")}>
        <NewTabLink
          href={`${routes.docs}/guides/field-deployment/connect-a-gateway`}
          className={cx(inlineLinkClass, "self-center text-body-medium text-text-secondary")}
        >
          {formatMessage({ id: "feature.mesh.connectGateway.guide", defaultMessage: "Step-by-step guide" })}
        </NewTabLink>
        <div className={formActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.mesh.connectGateway.done", defaultMessage: "Done" })}
          </Button>
          {mesh.discover_gateways ? null : (
            <Button type="button" size="xs" onClick={onAddManually}>
              {formatMessage({ id: "page.meshes.detail.registerGateway", defaultMessage: "Add gateway manually" })}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <li className="grid min-w-0 grid-cols-[auto_1fr] gap-x-3 [counter-increment:step]">
      <span
        aria-hidden
        className="flex size-6 items-center justify-center rounded-full border border-separator-border text-caption-1-medium text-text-secondary tabular-nums before:content-[counter(step)]"
      />
      <div className="flex min-w-0 flex-col gap-3 text-body-regular text-text-secondary">
        <h3 className="-mb-2 text-body-medium text-text-primary">{title}</h3>
        {children}
      </div>
    </li>
  );
}
