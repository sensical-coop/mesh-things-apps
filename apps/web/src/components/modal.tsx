import { cx } from "@mtt/ui/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mtt/ui/vendor/shadcn/dialog";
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
        // The title and `dialogActionsClass` stay in place while the rest scrolls; focused fields stop clear of them.
        className={cx(
          "scroll-pt-16 scroll-pb-32 gap-0 p-0 sm:scroll-pb-20",
          size === "wide" && "max-w-2xl",
          size === "large" && "max-h-[calc(90dvh-var(--rs-kb,0px))] max-w-4xl",
        )}
      >
        <DialogTitle className="sticky top-0 z-10 bg-background-primary-default px-5 pt-5 pb-1">{title}</DialogTitle>
        {description ? <DialogDescription className="px-5 pb-1">{description}</DialogDescription> : null}
        <div className="grid min-w-0 grid-cols-1 gap-4 px-5 pt-3 pb-5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
