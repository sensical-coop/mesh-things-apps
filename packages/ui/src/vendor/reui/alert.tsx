import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@mtt/ui/utils"

const alertVariants = cva(
  [
    "relative grid w-full grid-cols-[0_1fr] items-center gap-y-0.5 border border-separator-border bg-background-primary-default text-sm text-text-primary has-[>svg]:grid-cols-[auto_1fr] [&>svg]:row-span-2 [&>svg]:size-5 [&>svg]:self-center",
    "has-[>[data-slot=alert-title]+[data-slot=alert-description]]:**:data-[slot=alert-action]:sm:row-end-3",
    "has-[>[data-slot=alert-title]+[data-slot=alert-description]]:items-start",
    // Stretched to the height of the one beside it, its lines stay together.
    "content-center",
    "oa-squircle",
    "px-3",
    "py-2",
    "has-[>svg]:gap-x-2.5",
  ],
  {
    variants: {
      variant: {
        // House restyle: a flat tint of the status chips' colours, in place of the kit's own tokens.
        default: "bg-background-secondary-default [&>svg]:text-text-secondary",
        destructive: "border-accent-500/40 bg-status-rose-background/60 [&>:not([data-slot=alert-description])]:text-status-rose-text [&>svg:not([data-slot])]:text-accent-500",
        warning: "border-status-orange-text/40 bg-status-orange-background/30 [&>:not([data-slot=alert-description])]:text-status-orange-text",
        caution:
          "border-warning-border bg-warning-background [&>:not([data-slot=alert-description])]:text-status-yellow-text",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 text-body-medium",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        // House restyle: as strong as the warning banner's text.
        "col-start-2 grid justify-items-start gap-1 text-body-regular text-text-primary [&_p]:leading-relaxed",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn(
        "flex gap-1.5 max-sm:col-start-2 max-sm:mt-2 max-sm:justify-start sm:col-start-3 sm:row-start-1 sm:justify-end sm:self-center",
        className
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
