import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FramePanel } from "@mtt/ui/vendor/reui/frame";
import { Navigate } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { ShaderBackdrop } from "@/components/auth-shader-backdrop";
import { StatusCopy } from "@/components/status-copy";
import { useMeQuery } from "@/features/auth/queries";
import { isOwnerSession } from "@/features/auth/session";
import { ResendVerificationButton } from "@/features/auth/ui/resend-verification-button";
import { useLogout } from "@/features/auth/use-logout";
import { routes } from "@/router";

export function VerifyPendingPage(): ReactElement {
  const { formatMessage } = useIntl();
  const me = useMeQuery();
  const logout = useLogout();

  if (me.isPending) {
    return <div className="min-h-svh bg-background-full" />;
  }
  if (me.error) {
    return <Navigate to={routes.signup} />;
  }
  if (isOwnerSession(me)) {
    return <Navigate to={routes.meshes} />;
  }

  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background-secondary-default px-4 py-16 sm:px-6 sm:py-24">
      <ShaderBackdrop />
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <LanguageSwitcher />
      </div>
      <div className="relative w-full max-w-md">
        <Frame className="w-full shadow-card" spacing="lg">
          <FramePanel className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="text-title-2-medium text-text-primary">
                {formatMessage({ id: "page.verifyPending.title", defaultMessage: "Check your email" })}
              </h1>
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
            </div>
            <ResendVerificationButton sentAt={me.data.email_verification_sent_at} />
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              {formatMessage({ id: "page.verifyPending.signOut", defaultMessage: "Not you? Sign out" })}
            </Button>
          </FramePanel>
        </Frame>
      </div>
    </main>
  );
}
