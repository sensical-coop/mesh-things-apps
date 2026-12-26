import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import type { ReactElement } from "react";

export function FormCheckbox({
  id,
  name,
  label,
  hint,
  defaultChecked,
  onCheckedChange,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}): ReactElement {
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={id}
        name={name}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange ? (checked) => onCheckedChange(checked === true) : undefined}
      />
      <FieldContent>
        <FieldLabel htmlFor={id} className="text-body-regular text-text-primary">
          {label}
        </FieldLabel>
        {hint ? (
          <FieldDescription className="text-caption-1-regular text-text-tertiary">{hint}</FieldDescription>
        ) : null}
      </FieldContent>
    </Field>
  );
}
