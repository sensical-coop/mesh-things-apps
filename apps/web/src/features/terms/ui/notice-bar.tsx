import type { ReactElement, ReactNode } from "react";

export function NoticeBar({ role, children }: { role?: "alert"; children: ReactNode }): ReactElement {
  return (
    <div
      role={role}
      className="oa-squircle mb-6 flex flex-wrap items-center justify-between gap-3 bg-background-secondary-default px-5 py-3 shadow-card"
    >
      {children}
    </div>
  );
}
