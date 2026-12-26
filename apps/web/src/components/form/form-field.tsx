import { Field, FieldDescription, FieldError, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { useEffect } from "react";
import type { ReactElement, ReactNode } from "react";

export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}): ReactElement {
  // A refused submit goes to its first wrong field, which a long dialog can have scrolled out of sight.
  // Fields run in order, so the first takes the focus and the rest leave it, as they do for someone typing.
  useEffect(() => {
    if (error && !document.activeElement?.matches("input, textarea, [role=combobox]")) {
      document.getElementById(id)?.focus();
    }
  }, [error, id]);
  return (
    <Field invalid={Boolean(error)}>
      <FieldLabel htmlFor={id} className="text-caption-1-medium text-text-secondary">
        {label}
      </FieldLabel>
      {children}
      {hint ? <FieldDescription className="text-caption-1-regular text-text-tertiary">{hint}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}
