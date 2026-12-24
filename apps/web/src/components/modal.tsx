import { cx } from "@mtt/ui/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mtt/ui/vendor/shadcn/dialog";
import type { ReactElement, ReactNode } from "react";

export type ModalSize = "default" | "wide" | "large";

export function Modal({
  open,
  title,
  description,
  onClose,
  size = "default",
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  /** `wide` for editors that lay fields side by side; `large` for long reference content. */
  size?: ModalSize;
  children: ReactNode;
}): ReactElement {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={cx(
          size === "wide" && "max-w-2xl",
          size === "large" && "max-h-[calc(90dvh-var(--rs-kb,0px))] max-w-4xl",
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
