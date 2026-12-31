import type { ComponentProps, ReactElement } from "react";

export type NewTabLinkProps = Omit<ComponentProps<"a">, "target" | "rel"> & { href: string };

/** A link that leaves the app, in a new tab. The page it opens can't reach this one or see its address. */
export function NewTabLink({ children, ...props }: NewTabLinkProps): ReactElement {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
