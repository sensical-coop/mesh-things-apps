import type * as React from "react";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@mtt/ui/utils";

// House restyle: Chip's caption size and the status tokens (its own greens and oranges are under 4.5:1 at this size),
// `info` in cyan like everywhere else, and spans, so it can sit in a button or a link.
const statusVariants = cva("inline-flex w-fit shrink-0 items-center gap-1.5 overflow-hidden rounded-full px-2 py-1 text-caption-1-medium whitespace-nowrap transition-colors", {
  variants: {
    variant: {
      default: "bg-background-tertiary-default text-text-primary/80 **:data-[slot=status-indicator]:bg-text-tertiary",
      success: "bg-status-lime-background text-status-lime-text **:data-[slot=status-indicator]:bg-status-lime-text",
      error: "bg-status-rose-background text-status-rose-text **:data-[slot=status-indicator]:bg-status-rose-text",
      warning: "bg-status-orange-background text-status-orange-text **:data-[slot=status-indicator]:bg-status-orange-text",
      info: "bg-status-cyan-background text-status-cyan-text **:data-[slot=status-indicator]:bg-status-cyan-text",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

interface StatusProps
  extends
    VariantProps<typeof statusVariants>,
    React.ComponentProps<"span">,
    useRender.ComponentProps<"span"> {}

function Status({
  className,
  variant = "default",
  render,
  ...props
}: StatusProps) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(statusVariants({ variant }), className),
      },
      props,
    ),
    render,
    state: {
      slot: "status",
      variant,
    },
  });
}

function StatusIndicator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="status-indicator"
      {...props}
      className={cn("relative flex size-2 shrink-0 rounded-full before:absolute before:inset-0 before:animate-ping before:rounded-full before:bg-inherit after:absolute after:inset-0.5 after:rounded-full after:bg-inherit", className)}
    />
  );
}

function StatusLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="status-label"
      {...props}
      className={cn("min-w-0 truncate", className)}
    />
  );
}

export { Status, StatusIndicator, StatusLabel, statusVariants };
