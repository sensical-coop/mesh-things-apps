import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { dialogActionsClass } from "@/lib/dialog-actions";

/** The caller owns the mutation and its error wording. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  pendingLabel,
  danger = false,
  pending,
  disabled = false,
  error,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  danger?: boolean;
  pending: boolean;
  /** A reason to refuse the confirm besides `pending`. */
  disabled?: boolean;
  error?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="flex flex-col gap-5">
        {children}
        {error ? <ErrorCopy>{error}</ErrorCopy> : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "common.confirmDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant={danger ? "danger" : "primary"}
            size="xs"
            disabled={pending || disabled}
            onClick={onConfirm}
          >
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
