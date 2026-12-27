import { SinkCreate, SinkWrite } from "@mtt/contracts";
import type { DeviceRead, SinkCredentials, SinkRead, StreamsEnum } from "@mtt/contracts";
import { orderStreams, SINK_STREAMS } from "@mtt/domain/sink/Sink";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldGroup, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { useDeviceMeshes } from "@/features/device/queries";
import { meshTitle } from "@/features/mesh/model";
import { canEditMesh } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { singleDeviceIds, sinkStreamsError, sinkTitle } from "@/features/sink/model";
import { sinkRepository } from "@/features/sink/repository";
import { SinkMeshDevices } from "@/features/sink/ui/sink-mesh-devices";
import { termsFields } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useGrantFormErrors } from "@/features/terms/use-grant-form-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { toggleIn } from "@/lib/toggle-in";

export type SinkDialogProps = {
  open: boolean;
  onClose: () => void;
  onSaved: (sink: SinkRead) => void;
} & (
  | { sink: SinkRead; termsAcceptance?: undefined; onCreated?: undefined }
  | {
      sink?: undefined;
      /** The terms step the operator went through first, needed to create a sink. */
      termsAcceptance: TermsAcceptance | null;
      /** Creating answers with the credentials, shown once. */
      onCreated: (credentials: SinkCredentials) => void;
    }
);

const COPY = defineMessages({
  termsRequired: {
    id: "feature.sink.dialog.termsRequired",
    defaultMessage: "Accept the sink terms before creating a sink.",
  },
  termsChanged: {
    id: "feature.sink.dialog.termsChanged",
    defaultMessage: "The sink terms have changed. Close this dialog and accept the current terms to create the sink.",
  },
  failedCreate: {
    id: "feature.sink.dialog.brokerFailed",
    defaultMessage: "The broker could not be set up, so the sink was not created. {detail}",
  },
  failedEdit: {
    id: "feature.sink.dialog.brokerFailedEdit",
    defaultMessage: "The broker could not be updated, so the sink was left as it was. {detail}",
  },
  forbidden: { id: "feature.sink.dialog.forbidden", defaultMessage: "Only operators can manage sinks." },
  notFound: {
    id: "feature.sink.dialog.notFound",
    defaultMessage: "This sink no longer exists. Close this dialog and refresh the list.",
  },
  fallback: {
    id: "feature.sink.dialog.error",
    defaultMessage: "The sink was not saved. Check the fields and try again.",
  },
});

const listClass =
  "oa-squircle-inset flex max-h-[45dvh] flex-col divide-y divide-separator-border overflow-x-hidden overflow-y-auto bg-background-secondary-default px-3";

function SinkDialogBody(props: SinkDialogProps): ReactElement {
  const { sink, termsAcceptance, onClose, onSaved } = props;
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const editing = sink !== undefined;
  const form = useGrantFormErrors(COPY, editing, termsAcceptance);
  const [streams, setStreams] = useState<ReadonlySet<string>>(() => new Set(sink?.streams ?? ["decoded"]));
  const [meshIds, setMeshIds] = useState<ReadonlySet<string>>(() => new Set(sink?.mesh_ids ?? []));
  // Each single device picked, with its mesh; a saved pick has none until it loads.
  const [devicePicks, setDevicePicks] = useState<ReadonlyMap<string, string | undefined>>(
    () => new Map(sink?.device_ids.map((id) => [id, undefined])),
  );
  const pickedIds = new Set(devicePicks.keys());
  const [expandedMeshes, setExpandedMeshes] = useState<ReadonlyMap<string, boolean>>(() => new Map());

  // Only meshes the caller may edit can be attached; the API also wants them owned by an operator.
  const meshes = useMeshesQuery();
  const eligibleMeshes = useMemo(() => (meshes.data ?? []).filter((mesh) => canEditMesh(mesh, me)), [meshes.data, me]);
  // The API names a sink's devices without their mesh. Those meshes start open, so the picks show.
  const savedDeviceMeshes = useDeviceMeshes(sink?.device_ids ?? [], true);
  const savedMeshIds = new Set(savedDeviceMeshes.values());

  function pickDevice(device: DeviceRead, checked: boolean) {
    setDevicePicks((current) => {
      const next = new Map(current);
      if (checked) {
        next.set(device.uuid, device.mesh_id);
      } else {
        next.delete(device.uuid);
      }
      return next;
    });
  }

  const streamCopy: Record<StreamsEnum, { label: string; hint?: string }> = {
    decoded: {
      label: formatMessage({ id: "feature.sink.dialog.stream.decoded", defaultMessage: "Decoded readings" }),
      hint: formatMessage({
        id: "feature.sink.dialog.stream.decodedHint",
        defaultMessage: "Every packet as decoded from the mesh: telemetry, positions and node info.",
      }),
    },
    derived: {
      label: formatMessage({ id: "feature.sink.dialog.stream.derived", defaultMessage: "Derived readings" }),
    },
    alarms: {
      label: formatMessage({ id: "feature.sink.dialog.stream.alarms", defaultMessage: "Alarms" }),
    },
  };

  const create = useMutation({
    ...sinkRepository.create(),
    onSuccess: (created) => {
      props.onCreated?.(created);
      onClose();
    },
    onError: form.onError,
  });
  const update = useMutation({
    ...sinkRepository.update(),
    onSuccess: (saved) => {
      onSaved(saved);
      onClose();
    },
    onError: form.onError,
  });
  const pending = create.isPending || update.isPending;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.termsMissing()) {
      return;
    }
    const label = String(new FormData(event.currentTarget).get("label") ?? "").trim();
    const chosenStreams = orderStreams(streams);
    const body = {
      label: label === "" ? null : label,
      streams: chosenStreams,
      mesh_ids: [...meshIds],
      device_ids: singleDeviceIds(
        devicePicks.keys(),
        meshIds,
        (id) => devicePicks.get(id) ?? savedDeviceMeshes.get(id),
      ),
    };
    const streamsError = sinkStreamsError(chosenStreams);
    const extra: Record<string, string> = streamsError ? { streams: streamsError } : {};
    if (editing) {
      form.submit(SinkWrite.safeParse(body), extra, (data) => update.mutate({ sinkId: sink.id, data }));
    } else {
      const withTerms = termsAcceptance ? { ...body, ...termsFields(termsAcceptance) } : body;
      form.submit(SinkCreate.safeParse(withTerms), extra, (data) => create.mutate({ data }));
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormField
          id="sink-label"
          label={formatMessage({ id: "feature.sink.dialog.label", defaultMessage: "Label" })}
          hint={formatMessage({ id: "feature.sink.dialog.labelHint", defaultMessage: "Example: Partner dashboard." })}
          error={form.errors.label}
        >
          <Input id="sink-label" name="label" autoComplete="off" defaultValue={sink?.label ?? ""} />
        </FormField>

        {/* Streams beside the mesh list on wide screens, so the list gets the height; stacked on phones. */}
        <div className="grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <fieldset className="flex min-w-0 flex-col gap-3">
            <legend className="mb-2 text-caption-1-medium text-text-secondary">
              {formatMessage({ id: "feature.sink.dialog.streams", defaultMessage: "Publish" })}
            </legend>
            {SINK_STREAMS.map((stream) => (
              <Field key={stream} orientation="horizontal" className="items-start">
                <Checkbox
                  className="mt-0.5"
                  id={`sink-stream-${stream}`}
                  checked={streams.has(stream)}
                  onCheckedChange={(checked) => setStreams((current) => toggleIn(current, stream, checked))}
                />
                <FieldLabel htmlFor={`sink-stream-${stream}`} className="flex flex-col items-start gap-0.5">
                  <span className="text-body-regular text-text-primary">{streamCopy[stream].label}</span>
                  {streamCopy[stream].hint ? (
                    <span className="text-caption-1-regular text-text-tertiary">{streamCopy[stream].hint}</span>
                  ) : null}
                </FieldLabel>
              </Field>
            ))}
            {form.errors.streams ? <ErrorCopy>{form.errors.streams}</ErrorCopy> : null}
          </fieldset>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-caption-1-medium text-text-secondary">
              {formatMessage({ id: "feature.sink.dialog.sendFrom", defaultMessage: "Send from" })}
            </legend>
            <p className="text-caption-1-regular text-text-tertiary">
              {formatMessage({
                id: "feature.sink.dialog.sendFromHint",
                defaultMessage:
                  "Select a mesh to send all its nodes, including nodes that join later, or select single devices.",
              })}
            </p>
            {meshes.isPending ? null : eligibleMeshes.length === 0 ? (
              <StatusCopy>
                {formatMessage({
                  id: "feature.sink.dialog.noMeshes",
                  defaultMessage: "You have no meshes to attach yet.",
                })}
              </StatusCopy>
            ) : (
              <div className={listClass}>
                {eligibleMeshes.map((mesh) => {
                  const whole = meshIds.has(mesh.id);
                  return (
                    <div key={mesh.id} className="flex flex-col gap-2 py-3">
                      <Field orientation="horizontal" className="items-start">
                        <Checkbox
                          className="mt-0.5"
                          id={`sink-mesh-${mesh.id}`}
                          checked={whole}
                          onCheckedChange={(checked) => setMeshIds((current) => toggleIn(current, mesh.id, checked))}
                        />
                        <FieldLabel htmlFor={`sink-mesh-${mesh.id}`} className="flex flex-col items-start gap-0.5">
                          <span className="text-body-medium text-text-primary">{meshTitle(mesh)}</span>
                          <span className="text-caption-1-regular text-text-tertiary">
                            {formatMessage({
                              id: "feature.sink.dialog.wholeMesh",
                              defaultMessage: "Whole mesh: all nodes, including new ones",
                            })}
                          </span>
                        </FieldLabel>
                      </Field>
                      <SinkMeshDevices
                        mesh={mesh}
                        whole={whole}
                        picked={pickedIds}
                        expanded={expandedMeshes.get(mesh.id) ?? savedMeshIds.has(mesh.id)}
                        onExpandedChange={(expanded) =>
                          setExpandedMeshes((current) => new Map(current).set(mesh.id, expanded))
                        }
                        onPick={pickDevice}
                      />
                    </div>
                  );
                })}
              </div>
            )}
            {form.errors.mesh_ids ? <ErrorCopy>{form.errors.mesh_ids}</ErrorCopy> : null}
            {form.errors.device_ids ? <ErrorCopy>{form.errors.device_ids}</ErrorCopy> : null}
          </fieldset>
        </div>
      </FieldGroup>
      {form.formError ? <ErrorCopy>{form.formError}</ErrorCopy> : null}
      <div className={dialogActionsClass}>
        <Button type="button" variant="secondary" size="xs" onClick={onClose}>
          {formatMessage({ id: "feature.sink.dialog.cancel", defaultMessage: "Cancel" })}
        </Button>
        <Button type="submit" size="xs" disabled={pending}>
          {editing
            ? pending
              ? formatMessage({ id: "feature.sink.dialog.saving", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.sink.dialog.save", defaultMessage: "Save sink" })
            : pending
              ? formatMessage({ id: "feature.sink.dialog.creating", defaultMessage: "Creating sink" })
              : formatMessage({ id: "feature.sink.dialog.create", defaultMessage: "Create sink" })}
        </Button>
      </div>
    </form>
  );
}

/** The modal stays mounted while it fades; its body, with every pick and error, goes with it. */
export function SinkDialog(props: SinkDialogProps): ReactElement {
  const { open, sink, onClose } = props;
  const { formatMessage } = useIntl();
  const editing = sink !== undefined;
  return (
    <Modal
      open={open}
      size="large"
      title={
        editing
          ? formatMessage(
              { id: "feature.sink.dialog.editTitle", defaultMessage: "Edit {sink}" },
              { sink: sinkTitle(sink) },
            )
          : formatMessage({ id: "feature.sink.dialog.createTitle", defaultMessage: "Create sink" })
      }
      description={
        editing
          ? formatMessage({
              id: "feature.sink.dialog.editDescription",
              defaultMessage: "Changes apply straight away. The credentials will not change.",
            })
          : formatMessage({
              id: "feature.sink.dialog.createDescription",
              defaultMessage: "Each sink has its own credentials.",
            })
      }
      onClose={onClose}
    >
      <SinkDialogBody {...props} />
    </Modal>
  );
}
