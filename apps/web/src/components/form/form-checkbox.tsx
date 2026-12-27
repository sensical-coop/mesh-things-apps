import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import type { ReactElement, ReactNode } from "react";

export function FormCheckbox({
  id,
  name,
  label,
  hint,
  defaultChecked,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  name?: string;
  label: ReactNode;
  hint?: ReactNode;
  defaultChecked?: boolean;
  checked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}): ReactElement {
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={id}
        name={name}
        defaultChecked={defaultChecked}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange ? (checked) => onCheckedChange(checked === true) : undefined}
      />
      <FieldContent className="min-w-0">
        <FieldLabel htmlFor={id} className="text-body-regular wrap-anywhere text-text-primary">
          {label}
        </FieldLabel>
        {hint ? (
          <FieldDescription className="text-caption-1-regular text-text-tertiary">{hint}</FieldDescription>
        ) : null}
      </FieldContent>
    </Field>
  );
}
