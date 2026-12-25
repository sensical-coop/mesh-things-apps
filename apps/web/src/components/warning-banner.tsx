import { Alert, AlertAction, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import { RiErrorWarningLine } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";

export type WarningBannerProps = {
  title: string;
  children: ReactNode;
  /** A button or link that resolves the warning. */
  action?: ReactNode;
};

/** A page-level warning: something on the page needs the owner's attention. */
export function WarningBanner({ title, children, action }: WarningBannerProps): ReactElement {
  return (
    <Alert role="status" variant="caution" className="mb-6">
      <RiErrorWarningLine aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
      {action ? <AlertAction>{action}</AlertAction> : null}
    </Alert>
  );
}
