import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";

export function AuthLink({
  to,
  inline = false,
  className,
  children,
}: {
  to: LinkProps["to"];
  inline?: boolean;
  className?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <Link
      to={to}
      className={cx(
        "underline underline-offset-2",
        inline ? "text-accent-600" : "text-body-medium text-text-primary",
        className,
      )}
    >
      {children}
    </Link>
  );
}
