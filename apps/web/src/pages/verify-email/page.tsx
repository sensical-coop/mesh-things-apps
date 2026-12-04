import { Frame, FramePanel } from "@mtt/ui/reui/frame";
import { Link } from "@tanstack/react-router";
import { parseAsString, useQueryState } from "nuqs";
import { type ReactElement } from "react";
import { useIntl } from "react-intl";
import { LanguageSwitcher } from "@mtt/ui/components/language-switcher";
import { ShaderBackdrop } from "@/components/auth-shader-backdrop";
import { StatusCopy } from "@/components/status-copy";
import { useVerifyEmailQuery } from "@/features/auth/queries";
import { routes } from "@/router";

export function VerifyEmailPage(): ReactElement {
  const { formatMessage } = useIntl();
  const [token] = useQueryState("token", parseAsString);
  const verify = useVerifyEmailQuery(token);

  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background-secondary-default px-4 py-16 sm:px-6 sm:py-24">
      <ShaderBackdrop />
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <LanguageSwitcher />
      </div>
      <div className="relative w-full max-w-md">
        <Frame className="w-full shadow-card" spacing="lg">
          <FramePanel className="flex flex-col gap-6">
            <h1 className="text-title-2-medium tracking-tight text-text-primary">
              {formatMessage({ id: "page.verifyEmail.title", defaultMessage: "Email verification" })}
            </h1>
            {!token || verify.isPending ? (
              <StatusCopy>
                {formatMessage({
                  id: "page.verifyEmail.confirming",
                  defaultMessage: "Confirming your email address…",
                })}
              </StatusCopy>
            ) : verify.isSuccess ? (
              <>
                <StatusCopy>
                  {formatMessage({
                    id: "page.verifyEmail.success",
                    defaultMessage: "Your email address has been verified. You can now sign in.",
                  })}
                </StatusCopy>
                <Link
                  to={routes.login}
                  className="text-body-medium text-text-primary underline underline-offset-2"
                >
                  {formatMessage({ id: "page.verifyEmail.goToSignIn", defaultMessage: "Go to sign in" })}
                </Link>
              </>
            ) : (
              <>
                <StatusCopy>
                  {formatMessage({
                    id: "page.verifyEmail.failure",
                    defaultMessage: "This verification link is invalid or has expired.",
                  })}
                </StatusCopy>
                <Link
                  to={routes.verifyPending}
                  className="text-body-medium text-text-primary underline underline-offset-2"
                >
                  {formatMessage({ id: "page.verifyEmail.requestNewLink", defaultMessage: "Request a new link" })}
                </Link>
              </>
            )}
          </FramePanel>
        </Frame>
      </div>
    </main>
  );
}
