import type { DeviceRead, Mesh } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { RiArrowDownSLine, RiArrowRightSLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SkeletonRows } from "@/components/skeleton-rows";
import { deviceTitle } from "@/features/device/model";
import { meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { inlineLinkClass } from "@/lib/link-class";

export type SinkMeshDevicesProps = {
  mesh: Mesh;
  /** The whole mesh is sent, so every device shows as included. */
  whole: boolean;
  picked: ReadonlySet<string>;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onPick: (device: DeviceRead, checked: boolean) => void;
};

/** A mesh's devices in the sink form, loaded only once opened. */
export function SinkMeshDevices({
  mesh,
  whole,
  picked,
  expanded,
  onExpandedChange,
  onPick,
}: SinkMeshDevicesProps): ReactElement {
  const { formatMessage } = useIntl();
  const devices = useMeshDevicesQuery(expanded ? mesh.id : undefined);
  const listId = `sink-mesh-devices-${mesh.id}`;
  const Arrow = expanded ? RiArrowDownSLine : RiArrowRightSLine;

  return (
    <>
      <button
        type="button"
        className={cx(
          "ms-7 inline-flex items-center gap-1 self-start text-caption-1-medium text-text-secondary",
          inlineLinkClass,
        )}
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-label={formatMessage(
          {
            id: "feature.sink.dialog.devicesOf",
            defaultMessage: "{count, plural, one {# device in {mesh}} other {# devices in {mesh}}}",
          },
          { count: mesh.device_count, mesh: meshTitle(mesh) },
        )}
        onClick={() => onExpandedChange(!expanded)}
      >
        <Arrow className="size-4 shrink-0" aria-hidden />
        {formatMessage(
          { id: "feature.sink.dialog.devices", defaultMessage: "{count, plural, one {# device} other {# devices}}" },
          { count: mesh.device_count },
        )}
      </button>
      {expanded ? (
        <div id={listId} className="flex flex-col gap-2 ps-6">
          {devices.isPending ? <SkeletonRows rows={2} /> : null}
          {devices.isError ? (
            <p className="text-caption-1-regular text-text-tertiary">
              {formatMessage({
                id: "feature.sink.dialog.devicesError",
                defaultMessage: "Devices didn't load. Collapse and expand the mesh to try again.",
              })}
            </p>
          ) : null}
          {devices.data?.length === 0 ? (
            <p className="text-caption-1-regular text-text-tertiary">
              {formatMessage({ id: "feature.sink.dialog.noDevices", defaultMessage: "No devices yet" })}
            </p>
          ) : null}
          {devices.data?.map((device) => (
            <Field key={device.uuid} orientation="horizontal">
              <Checkbox
                id={`sink-device-${device.uuid}`}
                checked={whole || picked.has(device.uuid)}
                disabled={whole}
                onCheckedChange={(checked) => onPick(device, checked)}
              />
              <FieldLabel htmlFor={`sink-device-${device.uuid}`} className="text-body-regular text-text-primary">
                {deviceTitle(device)}
                {whole ? (
                  <span className="text-caption-1-regular text-text-tertiary">
                    {formatMessage({
                      id: "feature.sink.dialog.includedWithMesh",
                      defaultMessage: "included with the mesh",
                    })}
                  </span>
                ) : null}
              </FieldLabel>
            </Field>
          ))}
        </div>
      ) : null}
    </>
  );
}
