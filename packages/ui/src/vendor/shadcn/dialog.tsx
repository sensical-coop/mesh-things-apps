import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button"
import { RiCloseLine } from "@remixicon/react"
import { cn } from "@mtt/ui/utils"
import { moveDialog, type DialogMotion } from "@mtt/ui/utils/dialog-motion"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn("fixed inset-0 isolate z-overlay bg-black/30", className)}
      {...props}
    />
  )
}

/** The popup's element. Its motion runs before the first paint, so it is never seen at rest first. */
function DialogSurface({
  open,
  popup,
  backdrop,
  ...props
}: React.ComponentProps<"div"> & {
  open: boolean
  popup: React.RefObject<HTMLDivElement | null>
  backdrop: React.RefObject<HTMLDivElement | null>
}) {
  const motion = React.useRef<DialogMotion>(undefined)
  React.useLayoutEffect(() => {
    if (popup.current) {
      motion.current = moveDialog(popup.current, backdrop.current, open, motion.current)
    }
  }, [open, popup, backdrop])
  return <div {...props} />
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  closeLabel = "Close",
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  closeLabel?: string
}) {
  const popup = React.useRef<HTMLDivElement>(null)
  const backdrop = React.useRef<HTMLDivElement>(null)
  return (
    <DialogPortal>
      <DialogOverlay ref={backdrop} />
      {/* At the bottom only on a phone, within reach of the thumb. --rs-kb: the on-screen keyboard's height on iOS, which dvh and `bottom: 0` ignore. */}
      <div className="rs-safe pointer-events-none fixed inset-x-0 top-0 bottom-(--rs-kb,0px) z-modal flex items-center justify-center [--rs-pad:--spacing(4)] max-sm:pointer-coarse:items-end">
        <DialogPrimitive.Popup
          ref={popup}
          render={(surface, { open }) => <DialogSurface {...surface} open={open} popup={popup} backdrop={backdrop} />}
          data-slot="dialog-content"
          className={cn(
            "oa-squircle pointer-events-auto relative grid max-h-[min(92dvh-var(--rs-kb,0px),54rem)] w-full max-w-md grid-cols-1 gap-4 overflow-y-auto border border-separator-border bg-background-primary-default p-5 text-text-primary shadow-dropdown outline-hidden",
            "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
            className
          )}
          {...props}
        >
          {children}
          {showCloseButton ? (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              render={
                <Button
                  variant="ghost"
                  size="xs"
                  iconOnly
                  leadingIcon={RiCloseLine}
                  aria-label={closeLabel}
                  className="absolute top-4.5 right-3.5 rounded-full"
                />
              }
            />
          ) : null}
        </DialogPrimitive.Popup>
      </div>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  closeLabel = "Close",
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
  closeLabel?: string
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton ? (
        <DialogPrimitive.Close
          render={<Button variant="secondary" size="xs" className="rounded-full" />}
        >
          {closeLabel}
        </DialogPrimitive.Close>
      ) : null}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-title-3-medium text-text-primary", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-body-regular text-text-secondary", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
