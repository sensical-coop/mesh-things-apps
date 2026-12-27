import type { ReactElement, ReactNode } from "react";

export type PageNoticeProps = {
  /** An icon or a short code, in the tile above the title. */
  mark: ReactNode;
  title: string;
  description: string;
  /** The ways out: retry, or a link back. */
  children: ReactNode;
  /** The technical message, for whoever reports it. */
  detail?: string;
};

/** What stands in for a page that can't be shown: centred, with what happened and what to do next. */
export function PageNotice({ mark, title, description, children, detail }: PageNoticeProps): ReactElement {
  return (
    <section className="oa-arrive mx-auto flex min-h-[65svh] max-w-md flex-col items-center justify-center text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-separator-border bg-background-secondary-default font-mono text-body-medium text-text-secondary">
        {mark}
      </div>
      <h1 className="mt-6 text-title-3-semibold text-balance text-text-primary">{title}</h1>
      <p className="mt-2 text-body-regular text-pretty text-text-secondary">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      {detail ? (
        <p className="mt-6 line-clamp-3 font-mono text-caption-1-regular wrap-anywhere text-text-tertiary">{detail}</p>
      ) : null}
    </section>
  );
}
