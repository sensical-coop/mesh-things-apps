import { cx } from "@mtt/ui/utils";
import { createLink } from "@tanstack/react-router";
import type { ComponentProps, ReactElement } from "react";
import { inlineLinkClass } from "@/lib/link-class";

function RowAnchor({ children, ...props }: ComponentProps<"a">): ReactElement {
  return (
    <a {...props} className={cx("oa-row-link", inlineLinkClass)}>
      {children}
    </a>
  );
}

/** The link that names a table row; `oa-row-link` stretches it over the whole row. */
export const RowLink = createLink(RowAnchor);
