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
    <div className="landing-plate landing-plate-padding flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-title-1-medium text-text-primary">{title}</h1>
        {intro}
      </div>
      {children}
    </div>
  );
}
