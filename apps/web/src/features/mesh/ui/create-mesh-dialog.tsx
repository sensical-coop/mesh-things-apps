import { MeshCreateRequest } from "@mtt/contracts";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { FieldGroup } from "@mtt/ui/components/ui/field";
import { Input } from "@mtt/ui/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, type ReactElement, useState } from "react";
import { useIntl } from "react-intl";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { discoveryNeedsOperator } from "@mtt/domain/mesh/psk";
import { DEFAULT_BROKER } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";
import { DiscoveryOperatorWarning } from "@/features/mesh/ui/discovery-operator-warning";
import { ProtocolField } from "@/features/mesh/ui/protocol-field";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";
import type { TermsAcceptance } from "@/features/terms/model";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { routes } from "@/router";

/** How "Create mesh" was started: the traffic's origin, and the mesh terms if it's the default broker. */
export type CreateMeshStart = { sourceId: string | null; termsAcceptance: TermsAcceptance | null };

export function CreateMeshDialog({
  start,
  onClose,
}: {
  /** Open while set. */
  start: CreateMeshStart | null;
  onClose: () => void;
}): ReactElement {
  const open = start !== null;
  const termsAcceptance = start?.termsAcceptance ?? null;
  const termsEnforced = useTermsEnforced() !== false;
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Only operators have sources to offer; everyone else's meshes use the default broker.
  const { isOperator } = useOwnerDirectory();
  const sources = useQuery({ ...sourceRepository.list(), enabled: open && isOperator });
  const protocols = useQuery({ ...meshRepository.protocols(), enabled: open });
  const [protocol, setProtocol] = useState<string | null>(null);
  const [discover, setDiscover] = useState(false);
  const [typedPsk, setTypedPsk] = useState("");
  const discoveryBlocked = !isOperator && discoveryNeedsOperator(discover, typedPsk, null);
  // The dialog stays mounted between sessions, so a pick from a cancelled one is dropped on close.
  const close = () => {
    setProtocol(null);
    setDiscover(false);
    setTypedPsk("");
    onClose();
  };
  const sourceItems = [
    {
      label: formatMessage({ id: "page.meshes.list.createDialog.defaultBroker", defaultMessage: "Default broker" }),
      value: DEFAULT_BROKER,
    },
    ...(sources.data ?? []).map((source) => ({ label: sourceTitle(source), value: source.id })),
  ];
  const create = useMutation({
    ...meshRepository.create(),
    onSuccess: async (mesh) => {
      await queryClient.invalidateQueries({ queryKey: meshRepository.listKey() });
      close();
      void navigate({ to: routes.mesh, params: { meshId: mesh.id } });
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });
  // Switching to the default broker in the form, after starting from a source, asks for the terms on save.
  const [awaitingTerms, setAwaitingTerms] = useState<Parameters<typeof create.mutate>[0] | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const label = String(form.get("label") ?? "").trim();
    const picked = String(form.get("source_id") ?? DEFAULT_BROKER);
    if (discoveryBlocked) return;
    const parsed = MeshCreateRequest.safeParse({
      channel_id: String(form.get("channel_id") ?? "").trim(),
      psk_b64: String(form.get("psk_b64") ?? ""),
      label: label === "" ? null : label,
      discover_gateways: form.get("discover_gateways") === "on",
      ...(protocol !== null ? { protocol } : {}),
      ...(isOperator && picked !== DEFAULT_BROKER ? { source_id: picked } : {}),
      // Required on the default broker; a mesh on a source is covered by the source's terms.
      ...(picked === DEFAULT_BROKER && termsAcceptance
        ? { terms_version: termsAcceptance.version, terms_locale: termsAcceptance.locale }
        : {}),
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    if (termsEnforced && picked === DEFAULT_BROKER && !termsAcceptance) {
      setAwaitingTerms({ data: parsed.data });
      return;
    }
    create.mutate({ data: parsed.data });
  }

  return (
    <Modal
      open={open}
      title={formatMessage({ id: "page.meshes.list.createDialog.title", defaultMessage: "Create mesh" })}
      onClose={close}
    >
      <form key={start ? `${start.sourceId ?? "default"}-${start.termsAcceptance?.version ?? "none"}` : "closed"} className="flex flex-col gap-5" onSubmit={onSubmit}>
        <FieldGroup>
          <FormField
            id="mesh-label"
            label={formatMessage({ id: "page.meshes.list.createDialog.label", defaultMessage: "Label" })}
            hint={formatMessage({
              id: "page.meshes.list.createDialog.labelHint",
              defaultMessage: "Optional. Shown instead of the channel ID.",
            })}
            error={errors.label}
          >
            <Input id="mesh-label" name="label" autoComplete="off" />
          </FormField>
          <FormField
            id="mesh-channel"
            label={formatMessage({ id: "page.meshes.list.createDialog.channelId", defaultMessage: "Channel ID" })}
            hint={formatMessage({
              id: "page.meshes.list.createDialog.channelIdHint",
              defaultMessage: "The Meshtastic channel name.",
            })}
            error={errors.channel_id}
          >
            <Input id="mesh-channel" name="channel_id" required autoComplete="off" />
          </FormField>
          <FormField
            id="mesh-psk"
            label={formatMessage({ id: "page.meshes.list.createDialog.psk", defaultMessage: "PSK" })}
            hint={formatMessage({
              id: "page.meshes.list.createDialog.pskHint",
              defaultMessage: "In Base64.",
            })}
            error={errors.psk_b64}
          >
            <Input
              id="mesh-psk"
              name="psk_b64"
              type="password"
              required
              autoComplete="new-password"
              onChange={(event) => setTypedPsk(event.target.value)}
            />
          </FormField>
          <div className="flex flex-col gap-1">
            <FormCheckbox
              id="mesh-discover-gateways"
              name="discover_gateways"
              label={formatMessage({
                id: "page.meshes.list.createDialog.discoverGateways",
                defaultMessage: "Add gateways automatically",
              })}
              onCheckedChange={setDiscover}
            />
            <p className="pl-7 text-caption-1-regular text-text-tertiary">
              {formatMessage({
                id: "page.meshes.list.createDialog.discoverGatewaysHint",
                defaultMessage:
                  "Register gateways automatically. Already discovered gateways are not removed if disabled.",
              })}
            </p>
            {discoveryBlocked ? <DiscoveryOperatorWarning /> : null}
          </div>
          <ProtocolField
            id="mesh-protocol"
            protocols={protocols.data}
            failed={protocols.isError}
            onRetry={() => void protocols.refetch()}
            current={null}
            value={protocol}
            onValueChange={setProtocol}
            error={errors.protocol}
          />
          {isOperator ? (
            <FormField
              id="mesh-source"
              label={formatMessage({ id: "page.meshes.list.createDialog.source", defaultMessage: "Source" })}
              hint={formatMessage({
                id: "page.meshes.list.createDialog.sourceHint",
                defaultMessage: "Leave on the default broker unless this mesh is bridged from another broker.",
              })}
              error={errors.source_id}
            >
              <FormSelect
                id="mesh-source"
                name="source_id"
                items={sourceItems}
                defaultValue={start?.sourceId ?? DEFAULT_BROKER}
              />
            </FormField>
          ) : null}
        </FieldGroup>
        {create.error ? (
          <StatusCopy>
            {formatMessage({
              id: "page.meshes.list.createDialog.error",
              defaultMessage: "The mesh was not created. Check the fields and try again.",
            })}
            {formLevelMessage(create.error) ? ` ${formLevelMessage(create.error)}` : ""}
            {errors.terms_version
              ? ` ${formatMessage({
                  id: "page.meshes.list.createDialog.termsChanged",
                  defaultMessage: "The mesh terms changed. Close this dialog and accept the current terms.",
                })}`
              : ""}
          </StatusCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={close}>
            {formatMessage({ id: "page.meshes.list.createDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="small" disabled={create.isPending || discoveryBlocked}>
            {create.isPending
              ? formatMessage({ id: "page.meshes.list.createDialog.creating", defaultMessage: "Creating mesh" })
              : formatMessage({ id: "page.meshes.list.createDialog.title", defaultMessage: "Create mesh" })}
          </Button>
        </div>
      </form>
      <TermsDialog
        open={awaitingTerms !== null}
        kind="mesh"
        onClose={() => setAwaitingTerms(null)}
        acceptLabel={formatMessage({ id: "page.meshes.list.createDialog.acceptAndCreate", defaultMessage: "Accept and create" })}
        onAccepted={(acceptance) => {
          if (!awaitingTerms) return;
          create.mutate(
            acceptance
              ? { data: { ...awaitingTerms.data, terms_version: acceptance.version, terms_locale: acceptance.locale } }
              : awaitingTerms,
          );
          setAwaitingTerms(null);
        }}
      />
    </Modal>
  );
}
