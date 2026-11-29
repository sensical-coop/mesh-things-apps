import { Button } from "@mtt/ui/components/base/buttons/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@mtt/ui/components/ui/dialog";
import { RiFullscreenLine } from "@remixicon/react";
import { type ReactElement, useState } from "react";
import { useIntl } from "react-intl";
import { FleetMap, type FleetPoint } from "./fleet-map";

/** A full screen button that opens the fleet map in a dialog filling most of the viewport. */
export function FleetMapDialog({ title, points }: { title: string; points: FleetPoint[] }): ReactElement {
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
        {formatMessage({ id: "page.meshes.detail.fleet.fullScreen", defaultMessage: "Full screen" })}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          closeLabel={formatMessage({ id: "page.meshes.detail.fleet.close", defaultMessage: "Close" })}
          className="h-[90dvh] max-h-[90dvh] max-w-[min(96vw,90rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {/* Mounted only while open, so MapLibre sizes itself to the dialog. */}
          <FleetMap points={points} className="size-full" />
        </DialogContent>
      </Dialog>
    </>
  );
}
