import type { ReactElement, ReactNode } from "react";

export function AuthCard({
  title,
  intro,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}): ReactElement {
  return (
    <div className="flex flex-col gap-7 **:data-[slot=field-label]:text-body-medium">
      <div className="flex flex-col gap-3">
        <h1 className="landing-h2">{title}</h1>
        {intro}
      </div>
      {children}
    </div>
  );
}
