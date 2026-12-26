import { cx } from "@mtt/ui/utils";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@mtt/ui/vendor/shadcn/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiMoreLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { SkeletonText } from "@/components/skeleton-text";
import type { Crumb } from "@/hooks/use-breadcrumb-label";
import { foldCrumbs, isFolded } from "@/lib/fold-crumbs";

const separatorClass =
  "before:mx-1.5 before:h-3.5 before:w-px before:shrink-0 before:rotate-18 before:bg-text-tertiary";
const targetClass =
  "flex min-h-7.5 min-w-0 items-center rounded-md px-0.5 text-body-regular text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset pointer-coarse:min-h-11";

/**
 * Where the page sits, from the root down to it. What doesn't fit folds into a "…" menu, the middle first;
 * the parent is always a link in sight.
 */
export function BreadcrumbTrail({
  crumbs,
  rootMark,
}: {
  crumbs: Array<Crumb>;
  /** Drawn for the first crumb instead of its label. */
  rootMark: ReactNode;
}): ReactElement {
  const { formatMessage } = useIntl();
  const listRef = useRef<HTMLOListElement>(null);
  const [folded, setFolded] = useState(0);
  const names = crumbs.map((crumb) => crumb.label ?? "").join("\n");

  // Widths are read once per set of names; a resize only does the sum again.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    let widths: Array<number> = [];
    let more = 0;
    const fold = () => setFolded(foldCrumbs(widths, list.getBoundingClientRect().width, more));
    const measure = () => {
      const items = [...list.children] as Array<HTMLElement>;
      const hidden = items.map((item) => item.hidden);
      for (const item of items) {
        item.hidden = false;
      }
      list.style.width = "max-content";
      widths = items.map((item) => item.getBoundingClientRect().width);
      // The "…" comes right after the root.
      [more = 0] = widths.splice(1, 1);
      list.style.width = "";
      for (const [index, item] of items.entries()) {
        item.hidden = hidden[index]!;
      }
      fold();
    };
    measure();
    const observer = new ResizeObserver(fold);
    observer.observe(list);
    let mounted = true;
    void document.fonts?.ready.then(() => {
      if (mounted) {
        measure();
      }
    });
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, [names]);

  const isHidden = (index: number) => isFolded(index, folded, crumbs.length);
  const items = crumbs.map((crumb, index) => {
    const label = crumb.label ?? <SkeletonText className="w-24" />;
    const last = index === crumbs.length - 1;
    return (
      <BreadcrumbItem
        // On the home page the root and the current page share a path.
        key={last ? "current" : crumb.to}
        hidden={isHidden(index)}
        // Only the current page gives way: it is also the heading, so nothing is lost.
        className={cx("gap-0", last ? "min-w-0" : "shrink-0", index > 0 && separatorClass)}
      >
        {last && index > 0 ? (
          <BreadcrumbPage className="block min-w-0 truncate px-0.5 text-body-medium text-text-primary">
            {label}
          </BreadcrumbPage>
        ) : (
          <Link
            to={crumb.to}
            activeOptions={{ exact: true }}
            aria-label={index === 0 ? crumb.label : undefined}
            className={targetClass}
          >
            {index === 0 ? rootMark : label}
          </Link>
        )}
      </BreadcrumbItem>
    );
  });
  items.splice(
    1,
    0,
    <BreadcrumbItem key="more" hidden={!folded} className={cx("shrink-0 gap-0", !isHidden(0) && separatorClass)}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={formatMessage(
                {
                  id: "console.breadcrumbs.more",
                  defaultMessage: "{count,plural,one{Show # hidden level} other{Show # hidden levels}}",
                },
                { count: folded },
              )}
              className={cx(targetClass, "min-w-7.5 cursor-pointer justify-center pointer-coarse:min-w-11")}
            />
          }
        >
          <RiMoreLine aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto min-w-48">
          {crumbs.map((crumb, index) =>
            isHidden(index) ? (
              <DropdownMenuItem
                key={crumb.to}
                render={<Link to={crumb.to} />}
                className="px-2 py-1.5 text-body-medium hover:bg-dropdown-item-hover-background focus:bg-dropdown-item-hover-background data-highlighted:bg-dropdown-item-hover-background pointer-coarse:min-h-11"
              >
                {crumb.label ?? <SkeletonText className="w-24" />}
              </DropdownMenuItem>
            ) : null,
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </BreadcrumbItem>,
  );

  return (
    <Breadcrumb
      aria-label={formatMessage({ id: "console.breadcrumbs.label", defaultMessage: "Breadcrumb" })}
      className="min-w-0 flex-1 basis-0"
    >
      <BreadcrumbList ref={listRef} className="-ms-0.5 flex-nowrap gap-0">
        {items}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
