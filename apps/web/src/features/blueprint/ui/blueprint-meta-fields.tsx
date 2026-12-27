import type { PostprocessingBlueprint } from "@mtt/contracts";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";

/** Name, description and visibility, read back with `blueprintMeta`. Given a blueprint, they start from its values. */
export function BlueprintMetaFields({
  idPrefix,
  blueprint,
  nameError,
}: {
  idPrefix: string;
  blueprint?: PostprocessingBlueprint;
  nameError: string | undefined;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <FieldGroup>
      <FormField
        id={`${idPrefix}-name`}
        label={formatMessage({ id: "feature.blueprint.dialog.name", defaultMessage: "Name" })}
        error={nameError}
      >
        <Input id={`${idPrefix}-name`} name="name" required autoComplete="off" defaultValue={blueprint?.name} />
      </FormField>
      <FormField
        id={`${idPrefix}-description`}
        label={formatMessage({ id: "feature.blueprint.dialog.description", defaultMessage: "Description" })}
      >
        <Textarea id={`${idPrefix}-description`} name="description" defaultValue={blueprint?.description ?? ""} />
      </FormField>
      <FormCheckbox
        id={`${idPrefix}-public`}
        name="is_public"
        defaultChecked={blueprint?.is_public}
        label={formatMessage({
          id: "feature.blueprint.dialog.public",
          defaultMessage: "Public: anyone can attach this blueprint to their devices",
        })}
      />
    </FieldGroup>
  );
}
