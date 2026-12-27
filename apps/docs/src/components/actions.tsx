import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { cx } from "@mtt/ui/utils";
import type { ComponentProps } from "react";

export type DocumentationActionsProps = ComponentProps<"div">;

export function DocumentationActions({ className, ...props }: DocumentationActionsProps) {
  return (
    <div {...props} className={cx("flex items-center gap-2", className)}>
      <LanguageSwitcher />
      <ThemeToggleButton />
    </div>
  );
}
