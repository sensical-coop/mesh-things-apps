import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement, ReactNode } from "react";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { RefreshedHint } from "./refreshed-hint";
import { SkeletonText } from "./skeleton-text";

export type DetailHeaderProps = {
  /** Undefined while the record loads. */
  title: string | undefined;
  /** Its state, role and access; three at most in the normal case. */
  badges?: ReactNode;
  /** When the page's figures last arrived. */
  refreshedAt: number;
  actions?: ReactNode;
  /** What tells this record apart, as `DetailItem`s, the most useful first. */
  children?: ReactNode;
};

/** Top of a record's page: its name and state across from what can be done to it, then its key facts. */
export function DetailHeader({ title, badges, refreshedAt, actions, children }: DetailHeaderProps): ReactElement {
  return (
    <header className="mb-6 flex min-w-0 flex-col gap-4">
      <div className={cx(pageHeadingClass, "mb-0")}>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="min-w-0 text-title-2-semibold wrap-break-word text-text-primary">
            {title ?? <SkeletonText className="w-48" />}
          </h1>
          {badges}
        </div>
        <div className={cx(pageActionClass, "empty:hidden @2xl/page:gap-3")}>
          <RefreshedHint at={refreshedAt} />
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 empty:hidden @2xl/page:flex @2xl/page:flex-wrap @2xl/page:gap-x-10">
        {children}
      </dl>
    </header>
  );
}
