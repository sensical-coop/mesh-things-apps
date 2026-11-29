import { DeviceCreate } from "@mtt/contracts";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { FieldGroup } from "@mtt/ui/components/ui/field";
import { Input } from "@mtt/ui/components/ui/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, type ReactElement, useState } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { useRefreshMeshDevices } from "@/features/mesh/queries";
import { deviceRepository } from "@/features/device/repository";
import { NodeIdField } from "@/features/device/ui/node-id-field";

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
  const queryClient = useQueryClient();
  const refreshMeshDevices = useRefreshMeshDevices();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...deviceRepository.create(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: deviceRepository.listKey() });
      await refreshMeshDevices(meshId);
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

  return (
    <Modal
      open={open}
      title={formatMessage({ id: "page.meshes.detail.registerGatewayDialog.title", defaultMessage: "Register gateway" })}
      description={formatMessage({
        id: "page.meshes.detail.registerGatewayDialog.description",
        defaultMessage: "A registered gateway authorizes its traffic to be decoded.",
      })}
      onClose={onClose}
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
          <StatusCopy>
            {formatMessage({
              id: "page.meshes.detail.registerGatewayDialog.error",
              defaultMessage: "Registration failed. Check node ID and try again.",
            })}
            {formLevelMessage(create.error) ? ` ${formLevelMessage(create.error)}` : ""}
          </StatusCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={onClose}>
            {formatMessage({ id: "page.meshes.detail.registerGatewayDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="small" disabled={create.isPending}>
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
