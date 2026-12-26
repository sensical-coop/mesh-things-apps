import { DeviceCreate } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { deviceRepository } from "@/features/device/repository";
import { NodeIdField } from "@/features/device/ui/node-id-field";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export function RegisterDeviceDialog({
  meshId,
  open,
  onClose,
}: {
  meshId: string;
  open: boolean;
  onClose: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...deviceRepository.create(),
    onSuccess: () => {
      onClose();
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const label = String(form.get("label") ?? "").trim();
    // Empty when the node id doesn't parse; NodeIdField always posts decimal.
    const nodeId = String(form.get("node_id") ?? "");
    if (nodeId === "") {
      setErrors({
        node_id: formatMessage({
          id: "page.meshes.detail.registerGatewayDialog.nodeIdInvalid",
          defaultMessage: "Enter a valid node ID.",
        }),
      });
      return;
    }
    const parsed = DeviceCreate.safeParse({
      mesh_id: meshId,
      node_id: Number(nodeId),
      is_gateway: true,
      label: label === "" ? null : label,
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    create.mutate({ data: parsed.data });
  }

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    setErrors({});
    create.reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      title={formatMessage({
        id: "page.meshes.detail.registerGatewayDialog.title",
        defaultMessage: "Register gateway",
      })}
      description={formatMessage({
        id: "page.meshes.detail.registerGatewayDialog.description",
        defaultMessage: "A registered gateway authorizes its traffic to be decoded.",
      })}
      onClose={close}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <FieldGroup>
          <FormField
            id="device-label"
            label={formatMessage({ id: "page.meshes.detail.registerGatewayDialog.label", defaultMessage: "Label" })}
            error={errors.label}
          >
            <Input id="device-label" name="label" autoComplete="off" />
          </FormField>
          <NodeIdField id="device-node" name="node_id" error={errors.node_id} />
        </FieldGroup>
        {create.error ? (
          <ErrorCopy>
            {formatMessage({
              id: "page.meshes.detail.registerGatewayDialog.error",
              defaultMessage: "Registration failed. Check node ID and try again.",
            })}
            {formLevelMessage(create.error) ? ` ${formLevelMessage(create.error)}` : ""}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "page.meshes.detail.registerGatewayDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={create.isPending}>
            {create.isPending
              ? formatMessage({
                  id: "page.meshes.detail.registerGatewayDialog.registering",
                  defaultMessage: "Registering gateway",
                })
              : formatMessage({
                  id: "page.meshes.detail.registerGatewayDialog.title",
                  defaultMessage: "Register gateway",
                })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
