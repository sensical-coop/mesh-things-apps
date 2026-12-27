import type { AlgorithmParam } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import type { ComponentProps, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";

export function ParamField({
  id,
  param,
  ...input
}: { id: string; param: AlgorithmParam } & Omit<
  ComponentProps<typeof Input>,
  "id" | "placeholder" | "inputMode" | "autoComplete"
>): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <FormField
      id={id}
      label={param.unit ? `${param.name} (${formatUnit(param.unit)})` : param.name}
      hint={param.doc || undefined}
    >
      <Input
        {...input}
        id={id}
        autoComplete="off"
        inputMode={param.default === null || typeof param.default === "number" ? "decimal" : undefined}
        placeholder={
          param.required
            ? formatMessage({ id: "feature.blueprint.step.paramRequired", defaultMessage: "Required" })
            : formatMessage(
                { id: "feature.blueprint.step.paramDefault", defaultMessage: "Default {value}" },
                { value: JSON.stringify(param.default) },
              )
        }
      />
    </FormField>
  );
}
