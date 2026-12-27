import type { Mesh } from "@mtt/contracts";
import { discoveryNeedsOperator } from "@mtt/domain/mesh/psk";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import type { SelectItemOption } from "@/components/form/form-select";
import { StatusCopy } from "@/components/status-copy";
import { meshRepository } from "@/features/mesh/repository";
import { ProtocolField } from "@/features/mesh/ui/protocol-field";

/** What the form starts from when editing a mesh; none when creating one. */
export type MeshFormMesh = Pick<Mesh, "label" | "channel_id" | "discover_gateways" | "protocol" | "psk_b64">;

/** The form's picks that the submit needs, and whether the caller may save them. */
export function useMeshFormState(mesh: MeshFormMesh | undefined, isOperator: boolean) {
  const [protocol, setProtocol] = useState<string | null>(null);
  const [discover, setDiscover] = useState(mesh?.discover_gateways ?? false);
  const [typedPsk, setTypedPsk] = useState("");
  // The API checks discovery only when it or the PSK changes, so an unchanged mesh stays savable.
  const changed = !mesh || discover !== (mesh.discover_gateways ?? false) || typedPsk !== "";
  const discoveryBlocked =
    !isOperator && changed && discoveryNeedsOperator(discover, typedPsk, mesh ? mesh.psk_b64 : null);
  return { protocol, setProtocol, setDiscover, setTypedPsk, discoveryBlocked };
}

export type MeshFormFieldsProps = {
  mesh?: MeshFormMesh;
  form: ReturnType<typeof useMeshFormState>;
  errors: Record<string, string>;
  /** Between the key and the discovery checkbox. */
  afterKey?: ReactNode;
  /** Null when the caller has no source to pick. */
  source: { items: ReadonlyArray<SelectItemOption>; defaultValue: string; hint?: string; loading?: boolean } | null;
};

export function MeshFormFields({ mesh, form, errors, afterKey, source }: MeshFormFieldsProps): ReactElement {
  const { formatMessage } = useIntl();
  const protocols = useQuery(meshRepository.protocols());
  const editing = mesh !== undefined;
  return (
    <FieldGroup>
      <FormField
        id="mesh-label"
        label={formatMessage({ id: "feature.mesh.form.label", defaultMessage: "Label" })}
        hint={
          editing
            ? undefined
            : formatMessage({
                id: "page.meshes.list.createDialog.labelHint",
                defaultMessage: "Optional. Shown instead of the channel ID.",
              })
        }
        error={errors.label}
      >
        <Input id="mesh-label" name="label" autoComplete="off" defaultValue={mesh?.label ?? ""} />
      </FormField>
      <FormField
        id="mesh-channel"
        label={
          editing
            ? formatMessage({ id: "feature.mesh.editDialog.channelId", defaultMessage: "Channel ID" })
            : formatMessage({ id: "page.meshes.list.createDialog.channelId", defaultMessage: "Channel ID" })
        }
        hint={
          editing
            ? undefined
            : formatMessage({
                id: "page.meshes.list.createDialog.channelIdHint",
                defaultMessage: "The Meshtastic channel name.",
              })
        }
        error={errors.channel_id}
      >
        <Input id="mesh-channel" name="channel_id" required autoComplete="off" defaultValue={mesh?.channel_id} />
      </FormField>
      <FormField
        id="mesh-psk"
        label={formatMessage({ id: "feature.mesh.form.psk", defaultMessage: "Channel key (PSK)" })}
        hint={
          editing
            ? formatMessage({
                id: "feature.mesh.editDialog.pskHint",
                defaultMessage: "In Base64. Leave blank to keep the current key.",
              })
            : formatMessage({ id: "page.meshes.list.createDialog.pskHint", defaultMessage: "In Base64." })
        }
        error={errors.psk_b64}
      >
        <Input
          id="mesh-psk"
          name="psk_b64"
          type="password"
          required={!editing}
          autoComplete="new-password"
          onChange={(event) => form.setTypedPsk(event.target.value)}
        />
      </FormField>
      {afterKey}
      <div className="flex flex-col gap-1">
        <FormCheckbox
          id="mesh-discover-gateways"
          name="discover_gateways"
          label={formatMessage({
            id: "feature.mesh.form.discoverGateways",
            defaultMessage: "Add gateways automatically",
          })}
          hint={formatMessage({
            id: "feature.mesh.form.discoverGatewaysHint",
            defaultMessage: "Gateways already discovered are not removed if you turn this off.",
          })}
          defaultChecked={mesh?.discover_gateways ?? false}
          onCheckedChange={form.setDiscover}
        />
        {form.discoveryBlocked ? (
          <p role="alert" className="flex items-start gap-1.5 ps-6 text-caption-1-regular text-status-yellow-text">
            <RiErrorWarningLine className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {formatMessage({
              id: "feature.mesh.discoveryOperatorWarning",
              defaultMessage: "Only operators can enable automatic discovery with default or blank PSK.",
            })}
          </p>
        ) : null}
      </div>
      <ProtocolField
        id="mesh-protocol"
        protocols={protocols.data}
        failed={protocols.isError}
        onRetry={() => void protocols.refetch()}
        current={mesh?.protocol ?? null}
        value={form.protocol}
        onValueChange={form.setProtocol}
        error={errors.protocol}
      />
      {source ? (
        <FormField
          id="mesh-source"
          label={formatMessage({ id: "feature.mesh.form.source", defaultMessage: "Source" })}
          hint={source.hint}
          error={errors.source_id}
        >
          {source.loading ? (
            <StatusCopy>
              {formatMessage({ id: "feature.mesh.editDialog.sourcesLoading", defaultMessage: "Loading sources" })}
            </StatusCopy>
          ) : (
            <FormSelect id="mesh-source" name="source_id" items={source.items} defaultValue={source.defaultValue} />
          )}
        </FormField>
      ) : null}
    </FieldGroup>
  );
}
