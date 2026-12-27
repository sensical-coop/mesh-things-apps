import { SourceCreateRequest, SourceUpdateRequest } from "@mtt/contracts";
import type { SourceRead } from "@mtt/contracts";
import { validateSource } from "@mtt/domain/source/Source";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { Field, FieldGroup, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import { Modal } from "@/components/modal";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";
import { termsFields } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useGrantFormErrors } from "@/features/terms/use-grant-form-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type SourceDialogProps = {
  open: boolean;
  /** The source to edit; without one the dialog adds a new source. */
  source?: SourceRead;
  /** Required to add a source: the terms step the operator went through first. */
  termsAcceptance?: TermsAcceptance | null;
  onClose: () => void;
  onSaved: (source: SourceRead) => void;
};

const COPY = defineMessages({
  termsRequired: {
    id: "feature.source.dialog.termsRequired",
    defaultMessage: "Accept the source terms before adding a source.",
  },
  termsChanged: {
    id: "feature.source.dialog.termsChanged",
    defaultMessage: "The source terms have changed. Close this dialog and accept the current terms to add the source.",
  },
  failedCreate: {
    id: "feature.source.createDialog.bridgeFailed",
    defaultMessage: "The bridge could not be set up. The source was not saved. {detail}",
  },
  failedEdit: {
    id: "feature.source.dialog.bridgeFailedEdit",
    defaultMessage: "The bridge could not be reconfigured. No changes were applied. {detail}",
  },
  forbidden: { id: "feature.source.createDialog.forbidden", defaultMessage: "Only operators can add sources." },
  notFound: {
    id: "feature.source.dialog.notFound",
    defaultMessage: "This source no longer exists. Close this dialog and refresh the list.",
  },
  fallback: {
    id: "feature.source.createDialog.error",
    defaultMessage: "The source was not added. Check the fields and try again.",
  },
});

const QOS_ITEMS = [
  { label: "1 (at least once)", value: "1" },
  { label: "0 (at most once)", value: "0" },
] as const;

function optional(value: FormDataEntryValue | null): string | null {
  const text = String(value ?? "").trim();
  return text === "" ? null : text;
}

function SourceDialogBody({ source, termsAcceptance, onClose, onSaved }: SourceDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  // Editing only: the stored password is never returned. Kept unless unticked;
  // unticked and left blank removes it.
  const [keepPassword, setKeepPassword] = useState(true);
  const editing = source !== undefined;
  const form = useGrantFormErrors(COPY, editing, termsAcceptance);

  function onSuccess(saved: SourceRead) {
    onSaved(saved);
    onClose();
  }

  const create = useMutation({ ...sourceRepository.create(), onSuccess, onError: form.onError });
  const update = useMutation({ ...sourceRepository.update(), onSuccess, onError: form.onError });
  const pending = create.isPending || update.isPending;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.termsMissing()) {
      return;
    }
    const fields = new FormData(event.currentTarget);
    const password = optional(fields.get("password"));
    const body = {
      label: optional(fields.get("label")),
      server: String(fields.get("server") ?? "").trim(),
      ssl: fields.get("ssl") === "on",
      username: optional(fields.get("username")),
      topic: String(fields.get("topic") ?? "").trim(),
      qos: Number(fields.get("qos") ?? 1),
    };
    if (editing) {
      // Editing leaves the password out to keep it, or sends the new one, or "" to remove it.
      const edited = keepPassword ? body : { ...body, password: password ?? "" };
      form.submit(SourceUpdateRequest.safeParse(edited), validateSource(edited), (data) =>
        update.mutate({ sourceId: source.id, data }),
      );
    } else {
      const added = { ...body, password, ...(termsAcceptance ? termsFields(termsAcceptance) : {}) };
      form.submit(SourceCreateRequest.safeParse(added), validateSource(added), (data) => create.mutate({ data }));
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormField
          id="source-label"
          label={formatMessage({ id: "feature.source.createDialog.label", defaultMessage: "Label" })}
          error={form.errors.label}
        >
          <Input id="source-label" name="label" autoComplete="off" defaultValue={source?.label ?? ""} />
        </FormField>
        <FormField
          id="source-server"
          label={formatMessage({ id: "feature.source.createDialog.server", defaultMessage: "Server" })}
          hint={formatMessage({
            id: "feature.source.createDialog.serverHint",
            defaultMessage: "Remote broker as host:port, for example mqtt.example.org:1883.",
          })}
          error={form.errors.server}
        >
          <Input id="source-server" name="server" required autoComplete="off" defaultValue={source?.server} />
        </FormField>
        <FormField
          id="source-topic"
          label={formatMessage({ id: "feature.source.createDialog.topic", defaultMessage: "Topic filter" })}
          hint={formatMessage({
            id: "feature.source.createDialog.topicHint",
            defaultMessage: "For example msh/EU_868/2/e/MyChannel/#. $share and $SYS topics are not accepted.",
          })}
          error={form.errors.topic}
        >
          <Input id="source-topic" name="topic" required autoComplete="off" defaultValue={source?.topic} />
        </FormField>
        <FormCheckbox
          id="source-ssl"
          name="ssl"
          label={formatMessage({ id: "feature.source.createDialog.ssl", defaultMessage: "Connect over TLS" })}
          defaultChecked={source?.ssl ?? true}
        />
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <FormField
            id="source-username"
            label={formatMessage({ id: "feature.source.createDialog.username", defaultMessage: "Username" })}
            error={form.errors.username}
          >
            <Input id="source-username" name="username" autoComplete="off" defaultValue={source?.username ?? ""} />
          </FormField>
          <FormField
            id="source-password"
            label={formatMessage({ id: "feature.source.createDialog.password", defaultMessage: "Password" })}
            hint={
              !editing
                ? formatMessage({
                    id: "feature.source.createDialog.passwordHint",
                    defaultMessage: "Stored for the bridge and never shown again.",
                  })
                : keepPassword
                  ? formatMessage({
                      id: "feature.source.dialog.passwordKeptHint",
                      defaultMessage: "The current password stays. Untick below to change or remove it.",
                    })
                  : formatMessage({
                      id: "feature.source.dialog.passwordEditHint",
                      defaultMessage: "Type a new password, or leave blank to remove the current one.",
                    })
            }
            error={form.errors.password}
          >
            <Input
              id="source-password"
              name="password"
              type="password"
              autoComplete="new-password"
              disabled={editing && keepPassword}
            />
          </FormField>
        </div>
        {editing ? (
          <Field orientation="horizontal">
            <Checkbox
              id="source-keep-password"
              checked={keepPassword}
              onCheckedChange={(checked) => setKeepPassword(checked)}
            />
            <FieldLabel htmlFor="source-keep-password" className="text-body-regular text-text-primary">
              {formatMessage({ id: "feature.source.dialog.keepPassword", defaultMessage: "Keep password as is" })}
            </FieldLabel>
          </Field>
        ) : null}
        <FormField
          id="source-qos"
          label={formatMessage({ id: "feature.source.createDialog.qos", defaultMessage: "QoS" })}
          error={form.errors.qos}
        >
          <FormSelect id="source-qos" name="qos" items={QOS_ITEMS} defaultValue={String(source?.qos ?? 1)} />
        </FormField>
      </FieldGroup>
      {form.formError ? <ErrorCopy>{form.formError}</ErrorCopy> : null}
      <div className={dialogActionsClass}>
        <Button type="button" variant="secondary" size="xs" onClick={onClose}>
          {formatMessage({ id: "feature.source.createDialog.cancel", defaultMessage: "Cancel" })}
        </Button>
        <Button type="submit" size="xs" disabled={pending}>
          {editing
            ? pending
              ? formatMessage({ id: "feature.source.dialog.savingEdit", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.source.dialog.saveEdit", defaultMessage: "Save source" })
            : pending
              ? formatMessage({ id: "feature.source.createDialog.saving", defaultMessage: "Adding source" })
              : formatMessage({ id: "feature.source.createDialog.submit", defaultMessage: "Add source" })}
        </Button>
      </div>
    </form>
  );
}

/** The modal stays mounted while it fades; its body, with every field and error, goes with it. */
export function SourceDialog(props: SourceDialogProps): ReactElement {
  const { open, source, onClose } = props;
  const { formatMessage } = useIntl();
  const editing = source !== undefined;
  return (
    <Modal
      open={open}
      title={
        editing
          ? formatMessage(
              { id: "feature.source.dialog.editTitle", defaultMessage: "Edit {source}" },
              { source: sourceTitle(source) },
            )
          : formatMessage({ id: "feature.source.createDialog.title", defaultMessage: "Add source" })
      }
      description={
        editing
          ? formatMessage({
              id: "feature.source.dialog.editDescription",
              defaultMessage: "Saving will reconfigure this bridge. Meshes on this source will keep using it.",
            })
          : formatMessage({
              id: "feature.source.createDialog.description",
              defaultMessage:
                "Bridge a topic from another MQTT broker into this instance. Only you can see it and attach meshes to it.",
            })
      }
      onClose={onClose}
    >
      <SourceDialogBody {...props} />
    </Modal>
  );
}
