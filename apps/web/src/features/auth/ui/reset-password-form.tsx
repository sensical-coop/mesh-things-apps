import { MIN_PASSWORD_LENGTH } from "@mtt/domain/owner/password";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { AuthCard } from "@/components/auth-card";
import { FormField } from "@/components/form/form-field";
import { StatusCopy } from "@/components/status-copy";
import { passwordProblem } from "@/features/auth/password-rules";
import { authRepository } from "@/features/auth/repository";
import { AuthMessagePanel } from "@/features/auth/ui/auth-message-panel";
import { errorMessages, readApiError } from "@/lib/api-errors";
import { routes } from "@/router";

function InvalidLinkPanel(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <AuthMessagePanel
      title={formatMessage({ id: "page.resetPassword.invalidLink.title", defaultMessage: "Invalid link" })}
      body={formatMessage({
        id: "page.resetPassword.invalidLink.body",
        defaultMessage: "This password reset link is invalid or has expired.",
      })}
      to={routes.forgotPassword}
      linkLabel={formatMessage({
        id: "page.resetPassword.invalidLink.requestNew",
        defaultMessage: "Request a new link",
      })}
    />
  );
}

function NewPasswordForm({ token }: { token: string }): ReactElement {
  const { formatMessage } = useIntl();
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const resetPassword = useMutation(authRepository.resetPassword());

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("new_password") ?? "");
    const confirmPassword = String(form.get("confirm_password") ?? "");
    setError(null);

    const problem = passwordProblem(newPassword, confirmPassword);
    if (problem) {
      setError(
        problem === "tooShort"
          ? formatMessage(
              {
                id: "page.resetPassword.form.error.tooShort",
                defaultMessage: "Use at least {min} characters for the password.",
              },
              { min: MIN_PASSWORD_LENGTH },
            )
          : formatMessage({ id: "page.resetPassword.form.error.mismatch", defaultMessage: "Passwords don't match." }),
      );
      return;
    }

    try {
      await resetPassword.mutateAsync({ data: { token, new_password: newPassword } });
      setSucceeded(true);
    } catch (error_) {
      if (readApiError(error_).fields.token !== undefined) {
        setExpired(true);
        return;
      }
      const messages = errorMessages(error_, ["new_password"]);
      setError(
        messages.length > 0
          ? messages.join(" ")
          : formatMessage({
              id: "page.resetPassword.form.error.generic",
              defaultMessage: "Something went wrong. Check the details and try again.",
            }),
      );
    }
  }

  if (succeeded) {
    return (
      <AuthMessagePanel
        title={formatMessage({ id: "page.resetPassword.success.title", defaultMessage: "Password updated" })}
        body={formatMessage({
          id: "page.resetPassword.success.body",
          defaultMessage: "Your password has been changed. Sign in with your new password.",
        })}
        to={routes.login}
        linkLabel={formatMessage({ id: "page.resetPassword.success.goToSignIn", defaultMessage: "Go to sign in" })}
      />
    );
  }
  if (expired) {
    return <InvalidLinkPanel />;
  }

  return (
    <AuthCard title={formatMessage({ id: "page.resetPassword.form.title", defaultMessage: "Set a new password" })}>
      <form className="flex flex-col gap-5" onSubmit={(e) => void onSubmit(e)}>
        <FieldGroup>
          <FormField
            id="reset-password-new"
            label={formatMessage({ id: "page.resetPassword.form.newPassword", defaultMessage: "New password" })}
          >
            <Input
              id="reset-password-new"
              name="new_password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
            />
          </FormField>
          <FormField
            id="reset-password-confirm"
            label={formatMessage({
              id: "page.resetPassword.form.confirmPassword",
              defaultMessage: "Confirm password",
            })}
          >
            <Input
              id="reset-password-confirm"
              name="confirm_password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
            />
          </FormField>
        </FieldGroup>
        {error ? <StatusCopy>{error}</StatusCopy> : null}
        <Button type="submit" size="xs" disabled={resetPassword.isPending} className="mt-1">
          {resetPassword.isPending
            ? formatMessage({ id: "page.resetPassword.form.submitting", defaultMessage: "Resetting" })
            : formatMessage({ id: "page.resetPassword.form.submit", defaultMessage: "Reset password" })}
        </Button>
      </form>
    </AuthCard>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }): ReactElement {
  return token ? <NewPasswordForm token={token} /> : <InvalidLinkPanel />;
}
