import { SinkCreate, SinkWrite } from "@mtt/contracts";
import type { SinkCredentials, SinkRead, StreamsEnum } from "@mtt/contracts";
import { orderStreams, SINK_STREAMS } from "@mtt/domain/sink/Sink";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { deviceTitle } from "@/features/device/model";
import { deviceRepository } from "@/features/device/repository";
import { meshTitle } from "@/features/mesh/model";
import { canEditMesh } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { devicesByMesh, singleDeviceIds, sinkStreamsError, sinkTitle } from "@/features/sink/model";
import { sinkRepository } from "@/features/sink/repository";
import type { TermsAcceptance } from "@/features/terms/model";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type SinkDialogProps = {
  open: boolean;
  /** The sink to edit; without one the dialog creates a new sink. */
  sink?: SinkRead;
  /** Required to create a sink: the terms step the operator went through first. */
  termsAcceptance?: TermsAcceptance | null;
  onClose: () => void;
  /** Creating answers with the credentials, shown once. */
  onCreated: (credentials: SinkCredentials) => void;
  onSaved: (sink: SinkRead) => void;
};

const listClass =
  "oa-squircle-inset flex max-h-[45dvh] flex-col divide-y divide-separator-border overflow-x-hidden overflow-y-auto bg-background-secondary-default px-3";

function toggled(set: ReadonlySet<string>, id: string, on: boolean): Set<string> {
  const next = new Set(set);
  if (on) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

export function SinkDialog({
  open,
  sink,
  termsAcceptance,
  onClose,
  onCreated,
  onSaved,
}: SinkDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const editing = sink !== undefined;
  const termsEnforced = useTermsEnforced() !== false;
  const [streams, setStreams] = useState<ReadonlySet<string>>(() => new Set(sink?.streams ?? ["decoded"]));
  const [meshIds, setMeshIds] = useState<ReadonlySet<string>>(() => new Set(sink?.mesh_ids ?? []));
  const [deviceIds, setDeviceIds] = useState<ReadonlySet<string>>(() => new Set(sink?.device_ids ?? []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Only meshes the caller may edit can be attached; the API also wants them owned by an operator.
  const meshes = useMeshesQuery(undefined, open);
  const devices = useQuery({ ...deviceRepository.list(), enabled: open });
  const eligibleMeshes = useMemo(() => (meshes.data ?? []).filter((mesh) => canEditMesh(mesh, me)), [meshes.data, me]);
  // One list: each mesh, then its devices. Ticking a mesh sends all of them, so they show as included.
  const groups = useMemo(() => devicesByMesh(eligibleMeshes, devices.data ?? []), [eligibleMeshes, devices.data]);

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

  // Nothing changes on any failure: the API drops a new sink, or rolls an edit back,
  // when the broker or the pipeline can't be told.
  function onError(error: unknown) {
    const { status, detail, fields } = readApiError(error);
    const { non_field_errors: nonField, terms_version: termsError, ...byField } = fields;
    setErrors(byField);
    if (termsError) {
      setFormError(
        formatMessage({
          id: "feature.sink.dialog.termsChanged",
          defaultMessage:
            "The sink terms have changed. Close this dialog and accept the current terms to create the sink.",
        }),
      );
    } else if (status === 502) {
      setFormError(
        editing
          ? formatMessage(
              {
                id: "feature.sink.dialog.brokerFailedEdit",
                defaultMessage: "The broker could not be updated, so the sink was left as it was. {detail}",
              },
              { detail: detail ?? "" },
            )
          : formatMessage(
              {
                id: "feature.sink.dialog.brokerFailed",
                defaultMessage: "The broker could not be set up, so the sink was not created. {detail}",
              },
              { detail: detail ?? "" },
            ),
      );
    } else if (status === 403) {
      setFormError(
        formatMessage({ id: "feature.sink.dialog.forbidden", defaultMessage: "Only operators can manage sinks." }),
      );
    } else if (status === 404) {
      setFormError(
        formatMessage({
          id: "feature.sink.dialog.notFound",
          defaultMessage: "This sink no longer exists. Close this dialog and refresh the list.",
        }),
      );
    } else if (Object.keys(byField).length > 0) {
      setFormError(null);
    } else {
      setFormError(
        nonField ??
          detail ??
          formatMessage({
            id: "feature.sink.dialog.error",
            defaultMessage: "The sink was not saved. Check the fields and try again.",
          }),
      );
    }
  }

  const create = useMutation({
    ...sinkRepository.create(),
    onSuccess: (created) => {
      onCreated(created);
      close();
    },
    onError,
  });
  const update = useMutation({
    ...sinkRepository.update(),
    onSuccess: (saved) => {
      onSaved(saved);
      close();
    },
    onError,
  });
  const pending = create.isPending || update.isPending;

  function close() {
    setErrors({});
    setFormError(null);
    create.reset();
    update.reset();
    onClose();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && termsEnforced && !termsAcceptance) {
      setFormError(
        formatMessage({
          id: "feature.sink.dialog.termsRequired",
          defaultMessage: "Accept the sink terms before creating a sink.",
        }),
      );
      return;
    }
    const label = String(new FormData(event.currentTarget).get("label") ?? "").trim();
    const chosenStreams = orderStreams(streams);
    const body = {
      label: label === "" ? null : label,
      streams: chosenStreams,
      mesh_ids: [...meshIds],
      device_ids: singleDeviceIds(deviceIds, meshIds, (id) => devices.data?.find((row) => row.uuid === id)?.mesh_id),
    };
    const streamsError = sinkStreamsError(chosenStreams);
    setFormError(null);
    if (editing) {
      const parsed = SinkWrite.safeParse(body);
      const next = {
        ...(streamsError ? { streams: streamsError } : {}),
        ...(parsed.success ? {} : issueErrors(parsed.error.issues)),
      };
      setErrors(next);
      if (parsed.success && Object.keys(next).length === 0) {
        update.mutate({ sinkId: sink.id, data: parsed.data });
      }
      return;
    }
    const withTerms = termsAcceptance
      ? { ...body, terms_version: termsAcceptance.version, terms_locale: termsAcceptance.locale }
      : body;
    const parsed = SinkCreate.safeParse(withTerms);
    const next = {
      ...(streamsError ? { streams: streamsError } : {}),
      ...(parsed.success ? {} : issueErrors(parsed.error.issues)),
    };
    setErrors(next);
    if (parsed.success && Object.keys(next).length === 0) {
      create.mutate({ data: parsed.data });
    }
  }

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
      onClose={close}
    >
      <form key={sink?.id ?? "new"} className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormField
            id="sink-label"
            label={formatMessage({ id: "feature.sink.dialog.label", defaultMessage: "Label" })}
            hint={formatMessage({ id: "feature.sink.dialog.labelHint", defaultMessage: "Example: Partner dashboard." })}
            error={errors.label}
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
                <Field key={stream} orientation="horizontal">
                  <Checkbox
                    id={`sink-stream-${stream}`}
                    checked={streams.has(stream)}
                    onCheckedChange={(checked) => setStreams((current) => toggled(current, stream, checked))}
                  />
                  <FieldLabel htmlFor={`sink-stream-${stream}`} className="flex flex-col items-start gap-0.5">
                    <span className="text-body-regular text-text-primary">{streamCopy[stream].label}</span>
                    {streamCopy[stream].hint ? (
                      <span className="text-caption-1-regular text-text-tertiary">{streamCopy[stream].hint}</span>
                    ) : null}
                  </FieldLabel>
                </Field>
              ))}
              {errors.streams ? <FieldError>{errors.streams}</FieldError> : null}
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
              {meshes.isPending || devices.isPending ? null : groups.length === 0 ? (
                <StatusCopy>
                  {formatMessage({
                    id: "feature.sink.dialog.noMeshes",
                    defaultMessage: "You have no meshes to attach yet.",
                  })}
                </StatusCopy>
              ) : (
                <div className={listClass}>
                  {groups.map(({ mesh, devices: meshDevices }) => {
                    const whole = meshIds.has(mesh.id);
                    return (
                      <div key={mesh.id} className="flex flex-col gap-2 py-3">
                        <Field orientation="horizontal">
                          <Checkbox
                            id={`sink-mesh-${mesh.id}`}
                            checked={whole}
                            onCheckedChange={(checked) => setMeshIds((current) => toggled(current, mesh.id, checked))}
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
                        {meshDevices.length === 0 ? (
                          <p className="ps-7 text-caption-1-regular text-text-tertiary">
                            {formatMessage({ id: "feature.sink.dialog.noDevices", defaultMessage: "No devices yet" })}
                          </p>
                        ) : (
                          meshDevices.map((device) => (
                            <Field key={device.uuid} orientation="horizontal" className="ps-7">
                              <Checkbox
                                id={`sink-device-${device.uuid}`}
                                checked={whole || deviceIds.has(device.uuid)}
                                disabled={whole}
                                onCheckedChange={(checked) =>
                                  setDeviceIds((current) => toggled(current, device.uuid, checked))
                                }
                              />
                              <FieldLabel
                                htmlFor={`sink-device-${device.uuid}`}
                                className="text-body-regular text-text-primary"
                              >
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
                          ))
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {errors.mesh_ids ? <FieldError>{errors.mesh_ids}</FieldError> : null}
              {errors.device_ids ? <FieldError>{errors.device_ids}</FieldError> : null}
            </fieldset>
          </div>
        </FieldGroup>
        {formError ? <StatusCopy>{formError}</StatusCopy> : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={close}>
            {formatMessage({ id: "feature.sink.dialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="small" disabled={pending}>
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
    </Modal>
  );
}
