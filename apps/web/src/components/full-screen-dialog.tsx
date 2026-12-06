import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@mtt/ui/vendor/shadcn/dialog";
import { RiFullscreenLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";

/** A full screen button that opens `children` in a dialog filling most of the viewport. */
export function FullScreenDialog({ title, children }: { title: string; children: ReactNode }): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="small"
        variant="secondary"
        className="shrink-0"
        leadingIcon={RiFullscreenLine}
        onClick={() => setOpen(true)}
      >
        {formatMessage({ id: "common.fullScreen.open", defaultMessage: "Full screen" })}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          closeLabel={formatMessage({ id: "common.fullScreen.close", defaultMessage: "Close" })}
          className="h-[90dvh] max-h-[90dvh] max-w-[min(96vw,90rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {/* Mounted only while open, so a map sizes itself to the dialog. */}
          {children}
        </DialogContent>
      </Dialog>
    </>
  );
}
