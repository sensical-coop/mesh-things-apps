import { cx } from "@mtt/ui/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mtt/ui/vendor/shadcn/dialog";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useDialogPresence } from "@/hooks/use-dialog-presence";

type ModalSize = "default" | "wide" | "large";

/** The dialog of a form or a question. Shown while mounted; inside `DialogPresence`, it fades out when closed. */
export function Modal({
  title,
  description,
  onClose,
  size = "default",
  finalFocus,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  /** `wide` for editors that lay fields side by side; `large` for long reference content. */
  size?: ModalSize;
  /** Where the focus goes on closing, when what opened the dialog is gone by then. */
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
  children: ReactNode;
}): ReactElement {
  const { open, onExited } = useDialogPresence();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          onExited();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={finalFocus}
        // The content scrolls inside, so that the round corners also clip its scrollbar.
        className={cx(
          "flex flex-col gap-0 overflow-hidden p-0",
          size === "wide" && "max-w-2xl",
          size === "large" && "max-h-[calc(90dvh-var(--rs-kb,0px))] max-w-4xl",
        )}
      >
        <DialogTitle className="px-5 pt-5 pb-1">{title}</DialogTitle>
        {/* `dialogActionsClass` stays in place while the rest scrolls; focused fields stop clear of it. */}
        <div className="min-h-0 scroll-pt-4 scroll-pb-32 scrollbar-thin overflow-y-auto sm:scroll-pb-20">
          {description ? <DialogDescription className="px-5 pb-1">{description}</DialogDescription> : null}
          <div className="grid min-w-0 grid-cols-1 gap-4 px-5 pt-3 pb-5">{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
