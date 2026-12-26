import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiSettings3Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { IconTooltip } from "@/components/icon-tooltip";

export type SettingsButtonProps = {
  /** What it edits, e.g. "Edit mesh": the accessible name and the tooltip. */
  label: string;
  onClick: () => void;
  className?: string;
};

/** The one way to open an item's settings, everywhere: a cog, named by its label. */
export function SettingsButton({ label, onClick, className }: SettingsButtonProps): ReactElement {
  return (
    <IconTooltip label={label}>
      <Button
        type="button"
        size="xs"
        variant="secondary"
        iconOnly
        leadingIcon={RiSettings3Line}
        aria-label={label}
        className={className}
        onClick={onClick}
      />
    </IconTooltip>
  );
}
