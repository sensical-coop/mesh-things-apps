import { useState } from "react";
import { useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import type { ZodSafeParseResult } from "zod";
import type { TermsAcceptance } from "@/features/terms/model";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { issueErrors, readApiError } from "@/lib/api-errors";

/** A source's or a sink's own words for what can go wrong saving it. */
export type GrantFormCopy = {
  termsRequired: MessageDescriptor;
  termsChanged: MessageDescriptor;
  /** A 502 on create: the bridge or broker could not be set up. Takes `{detail}`. */
  failedCreate: MessageDescriptor;
  /** A 502 on edit. Takes `{detail}`. */
  failedEdit: MessageDescriptor;
  forbidden: MessageDescriptor;
  notFound: MessageDescriptor;
  fallback: MessageDescriptor;
};

/**
 * The error state of a source or sink form. Nothing changes on any failure: the API drops a new
 * row, or rolls an edit back, when the bridge or broker can't be told.
 */
export function useGrantFormErrors(
  copy: GrantFormCopy,
  editing: boolean,
  termsAcceptance: TermsAcceptance | null | undefined,
) {
  const { formatMessage } = useIntl();
  const termsEnforced = useTermsEnforced() !== false;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function onError(error: unknown) {
    const { status, detail, fields } = readApiError(error);
    const { non_field_errors: nonField, terms_version: termsError, ...byField } = fields;
    setErrors(byField);
    if (termsError) {
      // The terms changed between the step and the save: start again from the new text.
      setFormError(formatMessage(copy.termsChanged));
    } else if (status === 502) {
      setFormError(formatMessage(editing ? copy.failedEdit : copy.failedCreate, { detail: detail ?? "" }));
    } else if (status === 403) {
      setFormError(formatMessage(copy.forbidden));
    } else if (status === 404) {
      setFormError(formatMessage(copy.notFound));
    } else if (Object.keys(byField).length > 0) {
      setFormError(null);
    } else {
      setFormError(nonField ?? detail ?? formatMessage(copy.fallback));
    }
  }

  return {
    errors,
    formError,
    onError,
    /** Creating needs the terms step first, unless this instance asks for none. */
    termsMissing(): boolean {
      const missing = !editing && termsEnforced && !termsAcceptance;
      if (missing) {
        setFormError(formatMessage(copy.termsRequired));
      }
      return missing;
    },
    /** Shows what `parsed` and `extra` found wrong; sends the data only when nothing is. */
    submit<T>(parsed: ZodSafeParseResult<T>, extra: Record<string, string>, send: (data: T) => void) {
      const next = { ...extra, ...(parsed.success ? {} : issueErrors(parsed.error.issues)) };
      setFormError(null);
      setErrors(next);
      if (parsed.success && Object.keys(next).length === 0) {
        send(parsed.data);
      }
    },
  };
}
