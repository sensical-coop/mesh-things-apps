import type { Mesh } from "@mtt/contracts";
import { ProtocolStatus } from "@mtt/domain/mesh/protocol";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { WarningBanner } from "@/components/warning-banner";

export type MeshProtocolNoticeProps = {
  mesh: Pick<Mesh, "protocol" | "protocol_status" | "protocol_sunset">;
  /** Devices whose readings are lost or misread under the mesh's version. */
  mismatched: number;
  /** Only someone who can edit the mesh gets the button. */
  onChange?: () => void;
};

/** On the mesh page when its protocol needs attention: on its way out, or not what some devices run. */
export function MeshProtocolNotice({ mesh, mismatched, onChange }: MeshProtocolNoticeProps): ReactElement | null {
  const { formatMessage, formatDate } = useIntl();
  const action = onChange ? (
    <Button type="button" size="2xs" variant="tonal" onClick={onChange}>
      {formatMessage({ id: "feature.mesh.protocolNotice.change", defaultMessage: "Change protocol" })}
    </Button>
  ) : undefined;
  const banners: Array<ReactElement> = [];
  if (mismatched > 0) {
    banners.push(
      <WarningBanner
        key="mismatch"
        title={formatMessage({
          id: "feature.mesh.protocolNotice.mismatchTitle",
          defaultMessage: "Multiple firmwares detected",
        })}
        action={action}
      >
        {formatMessage(
          {
            id: "feature.mesh.protocolNotice.mismatch",
            defaultMessage:
              "{count, plural, one {# device runs} other {# devices run}} a different firmware version than the mesh, so some readings may be lost or misread. Update the firmware or change the mesh's protocol.",
          },
          { count: mismatched },
        )}
      </WarningBanner>,
    );
  }
  if (mesh.protocol_status === ProtocolStatus.Deprecated) {
    banners.push(
      <WarningBanner
        key="deprecated"
        title={formatMessage({
          id: "feature.mesh.protocolNotice.deprecatedTitle",
          defaultMessage: "Protocol deprecated",
        })}
        action={mismatched > 0 ? undefined : action}
      >
        {mesh.protocol_sunset
          ? formatMessage(
              {
                id: "feature.mesh.protocolNotice.deprecatedUntil",
                defaultMessage:
                  "Meshtastic {version} is deprecated and can't be chosen after {date}. Move to a newer protocol once the devices are updated.",
              },
              {
                version: mesh.protocol,
                date: formatDate(mesh.protocol_sunset, { dateStyle: "long", timeZone: "UTC" }),
              },
            )
          : formatMessage(
              {
                id: "feature.mesh.protocolNotice.deprecated",
                defaultMessage:
                  "Meshtastic {version} is deprecated. Move to a newer protocol once the devices are updated.",
              },
              { version: mesh.protocol },
            )}
      </WarningBanner>,
    );
  }
  if (mesh.protocol_status === ProtocolStatus.Sunset) {
    banners.push(
      <WarningBanner
        key="sunset"
        title={formatMessage({
          id: "feature.mesh.protocolNotice.sunsetTitle",
          defaultMessage: "Protocol past its sunset",
        })}
        action={mismatched > 0 ? undefined : action}
      >
        {formatMessage(
          {
            id: "feature.mesh.protocolNotice.sunset",
            defaultMessage:
              "Meshtastic {version} is retired. Its packets are still decoded, but move to a newer protocol once the devices are updated.",
          },
          { version: mesh.protocol },
        )}
      </WarningBanner>,
    );
  }
  return banners.length ? <>{banners}</> : null;
}
