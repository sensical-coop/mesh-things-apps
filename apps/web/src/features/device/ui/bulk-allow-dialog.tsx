import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { BulkDialog } from "@/components/bulk-dialog";
import { deviceTitle } from "@/features/device/model";
import { deviceRepository } from "@/features/device/repository";

export type BulkAllowDialogProps = {
  allow: boolean;
  devices: Array<DeviceRead>;
  onFinished: (failed: Array<DeviceRead>) => void;
  onClose: () => void;
};

export function BulkAllowDialog({ allow, devices, onFinished, onClose }: BulkAllowDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const count = devices.length;
  const gateways = devices.filter((device) => device.is_gateway).length;
  const consequence = allow
    ? ""
    : formatMessage({
        id: "feature.device.bulkAllow.blockDescription",
        defaultMessage: "Their readings are no longer stored, and anything the node sends while blocked is lost.",
      });
  const gatewayWarning =
    !allow && gateways > 0
      ? formatMessage(
          {
            id: "feature.device.bulkAllow.gateways",
            defaultMessage:
              "{count, plural, one {# of them is a gateway, so the data it relays for other devices stops too.} other {# of them are gateways, so the data they relay for other devices stops too.}}",
          },
          { count: gateways },
        )
      : "";

  return (
    <BulkDialog
      title={
        allow
          ? formatMessage(
              {
                id: "feature.device.bulkAllow.allowTitle",
                defaultMessage: "{count, plural, one {Allow # device} other {Allow # devices}}",
              },
              { count },
            )
          : formatMessage(
              {
                id: "feature.device.bulkAllow.blockTitle",
                defaultMessage: "{count, plural, one {Block # device} other {Block # devices}}",
              },
              { count },
            )
      }
      description={`${consequence} ${gatewayWarning}`.trim() || undefined}
      confirmLabel={
        allow
          ? formatMessage({ id: "feature.device.bulkAllow.allow", defaultMessage: "Allow" })
          : formatMessage({ id: "feature.device.bulkAllow.block", defaultMessage: "Block" })
      }
      items={devices}
      itemLabel={deviceTitle}
      send={(device) => deviceRepository.setAllowed(device.uuid, allow)}
      onFinished={onFinished}
      onClose={onClose}
    />
  );
}
