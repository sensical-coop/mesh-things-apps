import { Alert, AlertAction, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import { RiErrorWarningLine } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";

export type WarningBannerProps = {
  title: string;
  children: ReactNode;
  action?: ReactNode;
};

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
