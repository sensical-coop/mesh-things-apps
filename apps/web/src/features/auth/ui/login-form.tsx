import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { FormEvent, ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { AuthCard } from "@/components/auth-card";
import { AuthInput } from "@/components/auth-input";
import { AuthLink } from "@/components/auth-link";
import { FormField } from "@/components/form/form-field";
import { StatusCopy } from "@/components/status-copy";
import { useRefreshMe } from "@/features/auth/queries";
import { authRepository } from "@/features/auth/repository";
import { readApiError } from "@/lib/api-errors";
import { routes } from "@/router";

type FormatMessage = IntlShape["formatMessage"];

function loginErrorMessage(status: number | undefined, formatMessage: FormatMessage): string {
  if (status === 401) {
    return formatMessage({
      id: "page.login.form.error",
      defaultMessage: "Those credentials were not accepted. Check the email and password and try again.",
    });
  }
  if (status === 429) {
    return formatMessage({
      id: "page.login.form.error.throttled",
      defaultMessage: "Too many sign-in attempts. Wait a minute and try again.",
    });
  }
  return formatMessage({
    id: "page.login.form.error.generic",
    defaultMessage: "We couldn't sign you in right now. Try again in a moment.",
  });
}

export function LoginForm(): ReactElement {
  const { formatMessage } = useIntl();
  const refreshMe = useRefreshMe();
  const navigate = useNavigate();
  const { accountDeleted } = useSearch({ from: routes.login });
  const login = useMutation({
    ...authRepository.login(),
    // An unverified owner is signed in too, and only has the verify-pending page.
    onSuccess: async (owner) => {
      await refreshMe();
      await navigate({ to: owner.is_active ? routes.meshes : routes.verifyPending });
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ data: { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") } });
  }

  return (
    <AuthCard title={formatMessage({ id: "page.login.form.title", defaultMessage: "Sign in" })}>
      {accountDeleted ? (
        <StatusCopy className="text-accent-600">
          {formatMessage({
            id: "page.login.form.accountDeleted",
            defaultMessage: "Your account has been deleted.",
          })}
        </StatusCopy>
      ) : null}
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <FieldGroup>
          <FormField id="login-email" label={formatMessage({ id: "page.login.form.email", defaultMessage: "Email" })}>
            <AuthInput id="login-email" name="email" type="email" required autoComplete="username" />
          </FormField>
          {/* Last in the tab order, so Tab goes from the email to the password. */}
          <div className="relative">
            <FormField
              id="login-password"
              label={formatMessage({ id: "page.login.form.password", defaultMessage: "Password" })}
            >
              <AuthInput id="login-password" name="password" type="password" required autoComplete="current-password" />
            </FormField>
            <AuthLink
              to={routes.forgotPassword}
              className="absolute inset-e-0 top-0 text-caption-1-medium text-text-secondary"
            >
              {formatMessage({ id: "page.login.form.forgotPassword", defaultMessage: "Forgot password?" })}
            </AuthLink>
          </div>
        </FieldGroup>
        {login.error ? (
          <StatusCopy>{loginErrorMessage(readApiError(login.error).status, formatMessage)}</StatusCopy>
        ) : null}
        <Button type="submit" disabled={login.isPending} className="mt-1 h-11">
          {login.isPending
            ? formatMessage({ id: "page.login.form.signingIn", defaultMessage: "Signing in" })
            : formatMessage({ id: "page.login.form.signIn", defaultMessage: "Sign in" })}
        </Button>
      </form>
      <p className="text-body-regular text-text-secondary">
        <FormattedMessage
          id="page.login.form.noAccount"
          defaultMessage="Don't have an account? <link>Sign up</link>."
          values={{
            link: (chunks: ReactNode) => (
              <AuthLink to={routes.signup} inline>
                {chunks}
              </AuthLink>
            ),
          }}
        />
      </p>
    </AuthCard>
  );
}
