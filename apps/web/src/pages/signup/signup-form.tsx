import { MIN_PASSWORD_LENGTH } from "@mtt/domain/owner/password";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { RiArrowDownSLine } from "@remixicon/react";
import { useRef, useState } from "react";
import type { FormEvent, ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { AuthCard } from "@/components/auth-card";
import { AuthInput } from "@/components/auth-input";
import { AuthLink } from "@/components/auth-link";
import { FormField } from "@/components/form/form-field";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { passwordProblem } from "@/features/auth/password-rules";
import { useSignup } from "@/features/auth/use-signup";
import { termsFields, termsLocale } from "@/features/terms/model";
import { useAccountTermsQuery } from "@/features/terms/queries";
import { TermsChecklist } from "@/features/terms/ui/terms-checklist";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useTermsSelection } from "@/features/terms/use-terms-selection";
import { errorMessages, readApiError } from "@/lib/api-errors";
import { routes } from "@/router";

type FormatMessage = IntlShape["formatMessage"];

const THROTTLE_SECONDS_PATTERN = /available in (\d+) seconds/i;

const FORM_FIELDS = ["password", "email", "name", "terms_version"];

function formatSignupError(error: unknown, formatMessage: FormatMessage): string {
  const { status, detail } = readApiError(error);

  if (status === 429) {
    const seconds = Number(THROTTLE_SECONDS_PATTERN.exec(detail ?? "")?.[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return formatMessage(
        {
          id: "page.signup.form.error.throttled",
          defaultMessage:
            "{minutes, plural, one {Too many attempts. Try again in # minute.} other {Too many attempts. Try again in # minutes.}}",
        },
        { minutes: Math.ceil(seconds / 60) },
      );
    }
    return formatMessage({
      id: "page.signup.form.error.throttledGeneric",
      defaultMessage: "Too many attempts. Try again later.",
    });
  }

  const fieldMessages = errorMessages(error, FORM_FIELDS);
  if (fieldMessages.length > 0) {
    return fieldMessages.join(" ");
  }

  if (status === 409) {
    return formatMessage({
      id: "page.signup.form.error.duplicateEmail",
      defaultMessage: "That email is already registered. Try signing in instead.",
    });
  }

  return formatMessage({
    id: "page.signup.form.error.generic",
    defaultMessage: "Something went wrong. Check the details and try again.",
  });
}

function credentialsReadyOf({ email, password }: { email: string; password: string }): boolean {
  return email.trim() !== "" && password !== "";
}

export function SignupForm(): ReactElement {
  const { formatMessage } = useIntl();
  // Signing up accepts the account terms; the API serves their text and version. A
  // self-hosted instance asks for none (the route answers 404): no terms block at all.
  const terms = useAccountTermsQuery();
  const termsOff = useTermsEnforced() === false;
  const selection = useTermsSelection(terms.data);
  // The terms stay folded until the email and password are in, then open once by themselves.
  const [credentials, setCredentials] = useState({ email: "", password: "", confirm: "" });
  const [termsOpen, setTermsOpen] = useState(false);
  const autoOpened = useRef(false);
  const credentialsReady = credentialsReadyOf(credentials);
  const passwordMismatch = credentials.confirm !== "" && credentials.confirm !== credentials.password;
  const mismatchMessage = formatMessage({
    id: "page.signup.form.error.mismatch",
    defaultMessage: "Passwords don't match.",
  });

  function onCredential(field: "email" | "password" | "confirm", value: string) {
    const next = { ...credentials, [field]: value };
    setCredentials(next);
    if (!autoOpened.current && credentialsReadyOf(next)) {
      autoOpened.current = true;
      setTermsOpen(true);
    }
  }
  const termsAccepted = termsOff || selection.all;
  const [error, setError] = useState<string | null>(null);
  const signup = useSignup();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    if (!termsOff && (!terms.data || !termsAccepted)) {
      setTermsOpen(true);
      setError(
        formatMessage({
          id: "page.signup.form.termsRequired",
          defaultMessage: "Accept each statement to create your account.",
        }),
      );
      return;
    }
    const problem = passwordProblem(String(form.get("password") ?? ""), String(form.get("confirm_password") ?? ""));
    if (problem) {
      setError(
        problem === "mismatch"
          ? mismatchMessage
          : formatMessage(
              {
                id: "page.signup.form.error.tooShort",
                defaultMessage: "Use at least {min} characters for the password.",
              },
              { min: MIN_PASSWORD_LENGTH },
            ),
      );
      return;
    }
    try {
      await signup.mutateAsync({
        data: {
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
          ...(terms.data ? termsFields({ version: terms.data.version, locale: termsLocale(terms.data.locale) }) : {}),
        },
      });
    } catch (error_) {
      setError(formatSignupError(error_, formatMessage));
      // Out-of-date terms: load the current text so it can be accepted again.
      if (readApiError(error_).fields.terms_version) {
        selection.reset();
        setTermsOpen(true);
        void terms.refetch();
      }
    }
  }

  return (
    <AuthCard title={formatMessage({ id: "page.signup.form.title", defaultMessage: "Create your account" })}>
      <form className="flex flex-col gap-5" onSubmit={(e) => void onSubmit(e)}>
        <FieldGroup>
          <FormField id="signup-name" label={formatMessage({ id: "page.signup.form.name", defaultMessage: "Name" })}>
            <AuthInput id="signup-name" name="name" type="text" required autoComplete="name" />
          </FormField>
          <FormField id="signup-email" label={formatMessage({ id: "page.signup.form.email", defaultMessage: "Email" })}>
            <AuthInput
              id="signup-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              onChange={(event) => onCredential("email", event.currentTarget.value)}
            />
          </FormField>
          <FormField
            id="signup-password"
            label={formatMessage({ id: "page.signup.form.password", defaultMessage: "Password" })}
          >
            <AuthInput
              id="signup-password"
              name="password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              onChange={(event) => onCredential("password", event.currentTarget.value)}
            />
          </FormField>
          <FormField
            id="signup-confirm-password"
            label={formatMessage({ id: "page.signup.form.confirmPassword", defaultMessage: "Confirm password" })}
            error={passwordMismatch ? mismatchMessage : undefined}
          >
            <AuthInput
              id="signup-confirm-password"
              name="confirm_password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              aria-invalid={passwordMismatch || undefined}
              onChange={(event) => onCredential("confirm", event.currentTarget.value)}
            />
          </FormField>
        </FieldGroup>
        {termsOff ? null : (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="flex w-full items-start justify-between gap-3 rounded-lg text-start outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed"
              aria-expanded={termsOpen}
              aria-controls="signup-terms-panel"
              disabled={!credentialsReady && !termsOpen}
              onClick={() => setTermsOpen((open) => !open)}
            >
              <span className="flex flex-col gap-0.5">
                <span
                  className={cx(
                    "text-body-medium",
                    credentialsReady || termsOpen ? "text-text-primary" : "text-text-tertiary",
                  )}
                >
                  {terms.data?.title ?? formatMessage({ id: "page.signup.form.termsTitle", defaultMessage: "Terms" })}
                </span>
                <span className="text-caption-1-regular text-text-tertiary">
                  {!credentialsReady && !termsOpen
                    ? formatMessage({
                        id: "page.signup.form.termsLocked",
                        defaultMessage: "Add your email and password to see the terms.",
                      })
                    : formatMessage(
                        {
                          id: "page.signup.form.termsProgress",
                          defaultMessage: "{accepted} of {total} accepted",
                        },
                        { accepted: selection.accepted.size, total: terms.data?.statements.length ?? 0 },
                      )}
                </span>
              </span>
              <RiArrowDownSLine
                aria-hidden
                className={cx(
                  "mt-0.5 size-5 shrink-0 text-text-tertiary transition-transform motion-reduce:transition-none",
                  termsOpen && "rotate-180",
                )}
              />
            </button>
            {termsOpen ? (
              <div id="signup-terms-panel" className="oa-arrive flex flex-col gap-3">
                {terms.data ? (
                  <p className="text-caption-1-regular text-text-secondary">{terms.data.description}</p>
                ) : null}
                {terms.isPending ? <SkeletonRows /> : null}
                {terms.error ? (
                  <StatusCopy>
                    {formatMessage({
                      id: "page.signup.form.termsLoadError",
                      defaultMessage:
                        "The terms didn't load, and the account can't be created yet. Reload the page to try again.",
                    })}
                  </StatusCopy>
                ) : null}
                {terms.data ? (
                  <TermsChecklist
                    terms={terms.data}
                    kind="account"
                    accepted={selection.accepted}
                    idPrefix="signup-terms"
                    onToggle={selection.toggle}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        )}
        {error ? <StatusCopy>{error}</StatusCopy> : null}
        <Button type="submit" disabled={signup.isPending || !termsAccepted} className="mt-1 h-11">
          {signup.isPending
            ? formatMessage({ id: "page.signup.form.creating", defaultMessage: "Creating account" })
            : formatMessage({ id: "page.signup.form.submit", defaultMessage: "Create account" })}
        </Button>
      </form>
      <p className="text-body-regular text-text-secondary">
        <FormattedMessage
          id="page.signup.form.haveAccount"
          defaultMessage="Already have an account? <link>Sign in</link>."
          values={{
            link: (chunks: ReactNode) => (
              <AuthLink to={routes.login} inline>
                {chunks}
              </AuthLink>
            ),
          }}
        />
      </p>
    </AuthCard>
  );
}
