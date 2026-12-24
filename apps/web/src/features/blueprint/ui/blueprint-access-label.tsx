import type { PostprocessingBlueprint } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type BlueprintAccessLabelProps = {
  blueprint: Pick<PostprocessingBlueprint, "is_public">;
};

export function BlueprintAccessLabel({ blueprint }: BlueprintAccessLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <span className="text-body-2-regular text-text-secondary">
      {blueprint.is_public
        ? formatMessage({ id: "feature.blueprint.access.public", defaultMessage: "Public" })
        : formatMessage({ id: "feature.blueprint.access.private", defaultMessage: "Private" })}
    </span>
  );
}
