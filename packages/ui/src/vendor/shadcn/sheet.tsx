import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "@mtt/ui/utils"

/** A dialog pinned to the left edge: the console's navigation below `md`. */
function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetContent({ className, children, ...props }: SheetPrimitive.Popup.Props) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-overlay bg-black/30 transition-opacity duration-280 ease-(--oa-spring) data-ending-style:opacity-0 data-ending-style:duration-200 data-ending-style:ease-in-out data-starting-style:opacity-0 motion-reduce:duration-150 motion-reduce:data-ending-style:duration-100"
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          "rs-safe fixed inset-y-0 inset-s-0 z-modal flex h-svh w-72 max-w-[85vw] flex-col outline-hidden [--rs-pad:--spacing(3)]",
          "transition-transform duration-280 ease-(--oa-spring) data-ending-style:-translate-x-full data-ending-style:duration-200 data-ending-style:ease-in-out data-starting-style:-translate-x-full",
          "motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-ending-style:translate-x-0 motion-reduce:data-ending-style:opacity-0 motion-reduce:data-ending-style:duration-100 motion-reduce:data-starting-style:translate-x-0 motion-reduce:data-starting-style:opacity-0",
          className
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn("text-title-3-semibold", className)} {...props} />
}

export { Sheet, SheetContent, SheetTitle }
