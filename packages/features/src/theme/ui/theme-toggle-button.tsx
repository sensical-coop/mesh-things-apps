import { useTheme } from "@mtt/ui/hooks/use-theme";
import { toggleTheme } from "@mtt/ui/theme";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/vendor/shadcn/tooltip";
import { RiMoonLine, RiSunLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** Light/dark switch: a secondary icon button, or with `iconClass` a bare icon with a tooltip for a rail of preferences. */
export function ThemeToggleButton({ iconClass }: { iconClass?: string }): ReactElement {
  const theme = useTheme();
  const { formatMessage } = useIntl();
  const label = formatMessage({ id: "common.themeToggle.label", defaultMessage: "Toggle color theme" });
  const Icon = theme === "dark" ? RiSunLine : RiMoonLine;

  if (iconClass) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <button type="button" className={iconClass} aria-label={label} onClick={() => toggleTheme()}>
              <Icon aria-hidden className="size-4" />
            </button>
          }
        />
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Button
      type="button"
      variant="secondary"
      size="xs"
      iconOnly
      leadingIcon={Icon}
      aria-label={label}
      onClick={() => toggleTheme()}
    />
  );
}
