import type { ReactElement, ReactNode } from "react";

export type SettingRowProps = {
  title: ReactNode;
  description?: ReactNode;
  /** The row's action. */
  children?: ReactNode;
};

/** One line of a settings card: what it is, then its action at the end, or below it in a narrow card. */
export function SettingRow({ title, description, children }: SettingRowProps): ReactElement {
  return (
    <div className="flex flex-col items-start gap-3 @md:flex-row @md:items-center @md:justify-between @md:gap-6">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="flex flex-wrap items-center gap-2 text-body-medium text-text-primary">{title}</h3>
        {description ? <p className="text-caption-1-regular text-text-secondary">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}
