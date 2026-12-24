import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiDeleteBinLine } from "@remixicon/react";
import type { ReactElement } from "react";

export type DeleteButtonProps = {
  /** What it deletes, e.g. "Delete mesh": the accessible name and the tooltip. */
  label: string;
  /** Opens the confirmation; nothing is deleted from here, so the red stays on the button that does. */
  onClick: () => void;
  /** `small` beside a page title, `xs` in a table row. */
  size?: "small" | "xs";
};

/** The one way to start deleting an item, everywhere: a bin, named by its label. */
export function DeleteButton({ label, onClick, size = "xs" }: DeleteButtonProps): ReactElement {
  return (
    <Button
      type="button"
      size={size}
      variant="secondary"
      iconOnly
      leadingIcon={RiDeleteBinLine}
      aria-label={label}
      title={label}
      onClick={onClick}
    />
  );
}
