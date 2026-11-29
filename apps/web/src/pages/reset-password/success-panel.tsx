import { Frame, FramePanel } from "@mtt/ui/reui/frame";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";
import { routes } from "@/router";

export function SuccessPanel(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Frame className="shadow-card w-full" spacing="lg">
      <FramePanel className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-2-medium tracking-tight text-text-primary">
            {formatMessage({ id: "page.resetPassword.success.title", defaultMessage: "Password updated" })}
          </h1>
          <StatusCopy>
            {formatMessage({
              id: "page.resetPassword.success.body",
              defaultMessage: "Your password has been changed. Sign in with your new password.",
            })}
          </StatusCopy>
        </div>
        <Link to={routes.login} className="text-body-medium text-text-primary underline underline-offset-2">
          {formatMessage({ id: "page.resetPassword.success.goToSignIn", defaultMessage: "Go to sign in" })}
        </Link>
      </FramePanel>
    </Frame>
  );
}
