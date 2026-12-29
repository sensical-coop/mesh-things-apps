import type { Mesh } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ToolbarSelect } from "@/components/toolbar-select";
import { meshTitle } from "@/features/mesh/model";

export type MeshPickerProps = {
  meshes: ReadonlyArray<Mesh>;
  value: string;
  onChange: (meshId: string) => void;
  /** Adds a first choice for all of them at once, whose value is "". */
  allLabel?: string;
};

export function MeshPicker({ meshes, value, onChange, allLabel }: MeshPickerProps): ReactElement {
  const { formatMessage } = useIntl();
  const items = [
    ...(allLabel ? [{ value: "", label: allLabel }] : []),
    ...meshes.map((mesh) => ({ value: mesh.id, label: meshTitle(mesh) })),
  ];

  return (
    <ToolbarSelect
      className="min-w-48"
      label={formatMessage({ id: "feature.mesh.picker.label", defaultMessage: "Mesh" })}
      items={items}
      value={value}
      onChange={onChange}
    />
  );
}
