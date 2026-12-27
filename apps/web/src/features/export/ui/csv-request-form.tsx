import type { Export, Mesh } from "@mtt/contracts";
import { rangeProblem } from "@mtt/domain/export/Export";
import { ExportFormat, ExportStatus } from "@mtt/domain/export/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { RiDownloadLine } from "@remixicon/react";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import { LoadError } from "@/components/load-error";
import { SkeletonRows } from "@/components/skeleton-rows";
import { deviceTitle } from "@/features/device/model";
import { CsvContents } from "@/features/export/ui/csv-contents";
import { ExportProgress } from "@/features/export/ui/export-progress";
import { ExportRangeFields } from "@/features/export/ui/export-range-fields";
import type { ExportRange } from "@/features/export/ui/export-range-fields";
import type { RequestExportState } from "@/features/export/use-request-export";
import { meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";

export type CsvRequestDraft = {
  meshId: string;
  /** Null for every device of the mesh. */
  nodeIds: Array<number> | null;
  range: ExportRange;
};

export type CsvRequestFormProps = {
  meshes: ReadonlyArray<Mesh>;
  initial: CsvRequestDraft;
  requested: RequestExportState;
  /** The owner's download still being built, of any format: the API takes one at a time. */
  active: Export | undefined;
  /** The last download asked for on this page, as the list has it now. */
  own: Export | undefined;
};

/** A new CSV download: which mesh, all of its devices or some, and which days, beside what the file will hold. */
export function CsvRequestForm({ meshes, initial, requested, active, own }: CsvRequestFormProps): ReactElement {
  const { formatMessage } = useIntl();
  const [meshId, setMeshId] = useState(initial.meshId);
  const [nodeIds, setNodeIds] = useState<Array<number> | null>(initial.nodeIds);
  const [range, setRange] = useState(initial.range);
  const devices = useMeshDevicesQuery(meshId || undefined);
  const problem = rangeProblem(range.start, range.stop);
  const noneChosen = nodeIds !== null && nodeIds.length === 0;
  const chosen = new Set(nodeIds);
  const listed = (devices.data ?? []).map((device) => ({ node: device.node_id, title: deviceTitle(device) }));
  const known = new Set(listed.map(({ node }) => node));
  // A past download can name nodes that have since left the mesh. They are still asked for, so they stay in sight.
  const gone = meshId === initial.meshId ? (initial.nodeIds ?? []).filter((node) => !known.has(node)) : [];
  const choices = devices.data ? [...listed, ...gone.map((node) => ({ node, title: `Node ${node}` }))] : [];

  function toggle(node: number, checked: boolean) {
    requested.reset();
    setNodeIds((current) => {
      const next = new Set(current ?? []);
      if (checked) {
        next.add(node);
      } else {
        next.delete(node);
      }
      return [...next].sort((a, b) => a - b);
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!meshId || problem !== null || noneChosen) {
      return;
    }
    requested.request(meshId, { format: ExportFormat.Csv, ...range, ...(nodeIds ? { node_ids: nodeIds } : {}) });
  }

  function status(): string | undefined {
    if (requested.error) {
      return requested.error;
    }
    if (active && active.id !== own?.id) {
      return formatMessage({
        id: "feature.export.error.busy",
        defaultMessage: "You already have a download being prepared. Request this one once it's ready.",
      });
    }
    if (active) {
      return formatMessage({
        id: "feature.export.form.preparing",
        defaultMessage: "Preparing your download. We'll email you when it's ready.",
      });
    }
    if (own?.status === ExportStatus.Ready) {
      return formatMessage({
        id: "feature.export.form.ready",
        defaultMessage: "Your download is ready, in the history below.",
      });
    }
    if (own?.status === ExportStatus.Failed) {
      return formatMessage({
        id: "feature.export.form.failed",
        defaultMessage: "Your download failed. The history below says why.",
      });
    }
    return undefined;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form className="flex min-w-0 flex-col gap-5" onSubmit={onSubmit}>
        <FormField id="csv-mesh" label={formatMessage({ id: "feature.export.form.mesh", defaultMessage: "Mesh" })}>
          <FormSelect
            id="csv-mesh"
            name="mesh"
            required
            value={meshId}
            onValueChange={(next) => {
              requested.reset();
              setMeshId(next);
              setNodeIds(null);
            }}
            placeholder={formatMessage({ id: "feature.export.form.meshPlaceholder", defaultMessage: "Choose a mesh" })}
            items={meshes.map((mesh) => ({ value: mesh.id, label: meshTitle(mesh) }))}
          />
        </FormField>
        {meshId ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-caption-1-medium text-text-secondary">
              {formatMessage({ id: "feature.export.form.devices", defaultMessage: "Devices" })}
            </legend>
            <Field orientation="horizontal">
              <Checkbox
                id="csv-all-devices"
                checked={nodeIds === null}
                onCheckedChange={(checked) => {
                  requested.reset();
                  setNodeIds(checked ? null : []);
                }}
              />
              <FieldLabel htmlFor="csv-all-devices" className="text-body-regular text-text-primary">
                {formatMessage({ id: "feature.export.form.allDevices", defaultMessage: "Every device of the mesh" })}
              </FieldLabel>
            </Field>
            {nodeIds !== null ? (
              <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3">
                {devices.isPending ? <SkeletonRows rows={3} /> : null}
                <LoadError query={devices}>
                  {formatMessage({
                    id: "feature.export.form.devicesError",
                    defaultMessage: "The mesh's devices didn't load.",
                  })}
                </LoadError>
                {choices.length ? (
                  <ul className="grid max-h-56 gap-x-4 gap-y-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
                    {choices.map(({ node, title }) => (
                      <li key={node} className="min-w-0">
                        <Field orientation="horizontal">
                          <Checkbox
                            id={`csv-device-${node}`}
                            checked={chosen.has(node)}
                            onCheckedChange={(checked) => toggle(node, checked === true)}
                          />
                          <FieldLabel
                            htmlFor={`csv-device-${node}`}
                            className="min-w-0 text-body-regular wrap-anywhere text-text-primary"
                          >
                            {title}
                          </FieldLabel>
                        </Field>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {devices.data && choices.length === 0 ? (
                  <p className="text-body-regular text-text-tertiary">
                    {formatMessage({
                      id: "feature.export.form.noDevices",
                      defaultMessage: "This mesh has no devices yet.",
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}
            {noneChosen ? (
              <p className="text-caption-1-regular text-text-tertiary">
                {formatMessage({
                  id: "feature.export.form.chooseDevices",
                  defaultMessage: "Choose at least one device.",
                })}
              </p>
            ) : nodeIds !== null && choices.length ? (
              <p className="text-caption-1-regular text-text-tertiary tabular-nums">
                {formatMessage(
                  { id: "feature.export.form.chosen", defaultMessage: "{count, number} of {total, number} chosen" },
                  { count: nodeIds.length, total: choices.length },
                )}
              </p>
            ) : null}
          </fieldset>
        ) : null}
        <ExportRangeFields
          idPrefix="csv"
          presets
          value={range}
          onChange={(next) => {
            requested.reset();
            setRange(next);
          }}
        />
        <div className="mt-auto flex flex-wrap items-center justify-end gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-64 flex-col gap-2">
            <p className="text-body-regular text-text-secondary" role="status">
              {status()}
            </p>
            {active?.status === ExportStatus.Running ? (
              <div className="max-w-xs">
                <ExportProgress row={active} />
              </div>
            ) : null}
          </div>
          <Button
            type="submit"
            size="xs"
            leadingIcon={RiDownloadLine}
            disabled={active !== undefined || requested.pending || !meshId || problem !== null || noneChosen}
          >
            {requested.pending
              ? formatMessage({ id: "feature.export.device.requesting", defaultMessage: "Requesting" })
              : formatMessage({ id: "feature.export.device.request", defaultMessage: "Prepare CSV" })}
          </Button>
        </div>
      </form>
      <CsvContents range={range} />
    </div>
  );
}
