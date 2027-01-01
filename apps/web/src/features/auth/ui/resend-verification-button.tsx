import { secondsUntilResendAllowed } from "@mtt/domain/owner/verification";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";
import { useRefreshMe } from "@/features/auth/queries";
import { authRepository } from "@/features/auth/repository";

export function ResendVerificationButton({ sentAt }: { sentAt: string | null }): ReactElement {
  const { formatMessage } = useIntl();
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const refreshMe = useRefreshMe();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const resend = useMutation({
    ...authRepository.resendVerification(),
    onSuccess: () => setError(null),
    // A refusal (rate limit, a send from another tab) still moved `sentAt` on the server; the
    // global refetch runs only after a success, so fetch it here to start the countdown.
    onError: () => {
      void refreshMe();
      setError(
        formatMessage({
          id: "page.verifyPending.resend.error",
          defaultMessage: "We couldn't resend the email. Check back in a moment.",
        }),
      );
    },
  });

  const remaining = secondsUntilResendAllowed(sentAt, now);
  const disabled = remaining > 0 || resend.isPending;
  const label =
    remaining > 0
      ? formatMessage(
          { id: "page.verifyPending.resend.countdown", defaultMessage: "Resend available in {seconds}s" },
          { seconds: remaining },
        )
      : resend.isPending
        ? formatMessage({ id: "page.verifyPending.resend.sending", defaultMessage: "Sending" })
        : formatMessage({ id: "page.verifyPending.resend.button", defaultMessage: "Resend email" });

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="secondary" className="h-11" disabled={disabled} onClick={() => resend.mutate({})}>
        {label}
      </Button>
      {error ? <StatusCopy>{error}</StatusCopy> : null}
    </div>
  );
}
