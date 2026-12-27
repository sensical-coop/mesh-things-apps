import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { inlineLinkClass } from "@/lib/link-class";
import { routes } from "@/router";

export function NodeLink({
  deviceUuid,
  title,
  className,
  children,
}: {
  /** Nothing for a node that is not registered: it has no page. */
  deviceUuid: string | null | undefined;
  title?: string;
  className?: string;
  children: ReactNode;
}): ReactElement {
  return deviceUuid ? (
    <Link to={routes.device} params={{ deviceUuid }} title={title} className={cx(inlineLinkClass, className)}>
      {children}
    </Link>
  ) : (
    <span title={title} className={cx("text-text-secondary", className)}>
      {children}
    </span>
  );
}
