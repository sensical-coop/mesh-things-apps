import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { BulkDialog } from "@/components/bulk-dialog";
import { deviceTitle } from "@/features/device/model";
import { deviceRepository } from "@/features/device/repository";

export type BulkAllowDialogProps = {
  /** Allow the devices, or block them. */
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
    ? formatMessage({
        id: "feature.device.bulkAllow.allowDescription",
        defaultMessage: "Their readings are decoded and stored again from now on.",
      })
    : formatMessage({
        id: "feature.device.bulkAllow.blockDescription",
        defaultMessage:
          "Their readings stop being decoded and stored. What they send while blocked is lost. You can allow them again at any time.",
      });
  const gatewayWarning =
    !allow && gateways > 0
      ? formatMessage(
          {
            id: "feature.device.bulkAllow.gateways",
            defaultMessage:
              "{count, plural, one {# of them is a gateway: the traffic it relays for other devices stops too.} other {# of them are gateways: the traffic they relay for other devices stops too.}}",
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
      description={`${consequence} ${gatewayWarning}`.trim()}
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
