import { parseAsString, useQueryState } from "nuqs";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AuthCard } from "@/components/auth-card";
import { AuthLink } from "@/components/auth-link";
import { AuthShell } from "@/components/auth-shell";
import { StatusCopy } from "@/components/status-copy";
import { useVerifyEmailQuery } from "@/features/auth/queries";
import { routes } from "@/router";

export function VerifyEmailPage(): ReactElement {
  const { formatMessage } = useIntl();
  const [token] = useQueryState("token", parseAsString);
  const verify = useVerifyEmailQuery(token);

  return (
    <AuthShell>
      <AuthCard title={formatMessage({ id: "page.verifyEmail.title", defaultMessage: "Email verification" })}>
        {token && verify.isPending ? (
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
            <AuthLink to={routes.login}>
              {formatMessage({ id: "page.verifyEmail.goToSignIn", defaultMessage: "Go to sign in" })}
            </AuthLink>
          </>
        ) : (
          <>
            <StatusCopy>
              {formatMessage({
                id: "page.verifyEmail.failure",
                defaultMessage: "This verification link is invalid or has expired.",
              })}
            </StatusCopy>
            <AuthLink to={routes.verifyPending}>
              {formatMessage({ id: "page.verifyEmail.requestNewLink", defaultMessage: "Request a new link" })}
            </AuthLink>
          </>
        )}
      </AuthCard>
    </AuthShell>
  );
}
