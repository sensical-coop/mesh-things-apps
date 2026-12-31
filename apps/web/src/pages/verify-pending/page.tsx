import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Navigate } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { AuthCard } from "@/components/auth-card";
import { AuthShell } from "@/components/auth-shell";
import { StatusCopy } from "@/components/status-copy";
import { useSession } from "@/features/auth/queries";
import { ResendVerificationButton } from "@/features/auth/ui/resend-verification-button";
import { useLogout } from "@/features/auth/use-logout";
import { routes } from "@/router";

export function VerifyPendingPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { me, state } = useSession();
  const logout = useLogout();

  if (state === "guest") {
    return <Navigate to={routes.signup} />;
  }
  if (state === "active") {
    return <Navigate to={routes.meshes} />;
  }

  return (
    <AuthShell>
      {/* The card waits for the session: most visitors without one are sent to sign up. */}
      {me.data ? (
        <AuthCard
          title={formatMessage({ id: "page.verifyPending.title", defaultMessage: "Check your email" })}
          intro={
            <StatusCopy>
              <FormattedMessage
                id="page.verifyPending.body"
                defaultMessage="We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account."
                values={{
                  strong: (chunks: ReactNode) => <strong>{chunks}</strong>,
                  email: me.data.email,
                }}
              />
            </StatusCopy>
          }
        >
          <ResendVerificationButton sentAt={me.data.email_verification_sent_at} />
          <Button
            type="button"
            className="h-11"
            variant="secondary"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            {formatMessage({ id: "page.verifyPending.signOut", defaultMessage: "Not you? Sign out" })}
          </Button>
        </AuthCard>
      ) : null}
    </AuthShell>
  );
}
