import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiMoreLine } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";

export type RowMenuProps = {
  /** Whose actions they are: "Actions for LongFast". */
  name: string;
  /** `DropdownMenuItem`s. A dialog they open is rendered outside, or it would close with the menu. */
  children: ReactNode;
};

/** An item's actions behind one button: on its row, its card or its page. */
export function RowMenu({ name, children }: RowMenuProps): ReactElement {
  const { formatMessage } = useIntl();
  const label = formatMessage({ id: "common.rowMenu.label", defaultMessage: "Actions for {name}" }, { name });
  return (
    <DropdownMenu>
      <IconTooltip label={label}>
        <DropdownMenuTrigger
          render={
            <Button type="button" size="xs" variant="secondary" iconOnly leadingIcon={RiMoreLine} aria-label={label} />
          }
        />
      </IconTooltip>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
