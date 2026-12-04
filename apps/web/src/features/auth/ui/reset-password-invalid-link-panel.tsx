import { Frame, FramePanel } from "@mtt/ui/reui/frame";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";
import { routes } from "@/router";

export function InvalidLinkPanel(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Frame className="w-full shadow-card" spacing="lg">
      <FramePanel className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-2-medium tracking-tight text-text-primary">
            {formatMessage({ id: "page.resetPassword.invalidLink.title", defaultMessage: "Invalid link" })}
          </h1>
          <StatusCopy>
            {formatMessage({
              id: "page.resetPassword.invalidLink.body",
              defaultMessage: "This password reset link is invalid or has expired.",
            })}
          </StatusCopy>
        </div>
        <Link
          to={routes.forgotPassword}
          className="text-body-medium text-text-primary underline underline-offset-2"
        >
          {formatMessage({ id: "page.resetPassword.invalidLink.requestNew", defaultMessage: "Request a new link" })}
        </Link>
      </FramePanel>
    </Frame>
  );
}
