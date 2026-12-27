import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiArchiveLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import type { MeshArchiveState } from "@/features/archive/model";

export type ArchiveMenuItemProps = {
  state: MeshArchiveState;
  onClick: () => void;
};

export function ArchiveMenuItem({ state: { devices, archived }, onClick }: ArchiveMenuItemProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <DropdownMenuItem onClick={onClick}>
      <RiArchiveLine aria-hidden />
      <span className="flex-1">
        {formatMessage({ id: "feature.device.channelActions.archive", defaultMessage: "S3 storage" })}
      </span>
      {archived > 0 ? (
        <span className="text-caption-1-regular text-text-secondary tabular-nums">
          {archived === devices
            ? formatMessage({ id: "feature.device.channelActions.archiveOn", defaultMessage: "On" })
            : formatMessage(
                {
                  id: "feature.archive.menuItem.some",
                  defaultMessage: "{archived, number} of {devices, number}",
                },
                { archived, devices },
              )}
        </span>
      ) : null}
    </DropdownMenuItem>
  );
}
