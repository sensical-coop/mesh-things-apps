import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { useTheme } from "@mtt/ui/hooks/use-theme";
import { toggleTheme } from "@mtt/ui/theme";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiMoonLine, RiSunLine } from "@remixicon/react";
import type { ComponentProps } from "react";
import { useIntl } from "react-intl";

export type DocumentationActionsProps = ComponentProps<"div">;

export function DocumentationActions({ className, ...props }: DocumentationActionsProps) {
  const theme = useTheme();
  const { formatMessage } = useIntl();

  return (
    <div {...props} className={cx("flex items-center gap-2", className)}>
      <LanguageSwitcher />
      <Button
        variant="secondary"
        size="small"
        iconOnly
        leadingIcon={theme === "dark" ? RiSunLine : RiMoonLine}
        aria-label={formatMessage({ id: "common.themeToggle.label", defaultMessage: "Toggle color theme" })}
        onClick={toggleTheme}
      />
    </div>
  );
}
