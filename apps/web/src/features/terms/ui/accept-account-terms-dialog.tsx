import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { termsFields } from "@/features/terms/model";
import { termsRepository } from "@/features/terms/repository";
import { termsSaveError } from "@/features/terms/terms-save-error";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";

export type AcceptAccountTermsDialogProps = {
  open: boolean;
  onClose: () => void;
};

/** Accept the current account terms, e.g. after they changed since signing up. */
export function AcceptAccountTermsDialog({ open, onClose }: AcceptAccountTermsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const accept = useMutation({
    ...termsRepository.acceptAccount(),
    onSuccess: () => {
      close();
    },
  });

  function close() {
    accept.reset();
    onClose();
  }

  return (
    <TermsDialog
      open={open}
      kind="account"
      onClose={close}
      onAccepted={(acceptance) =>
        // No terms on this instance: nothing to accept.
        acceptance ? accept.mutate({ data: termsFields(acceptance) }) : close()
      }
      acceptLabel={formatMessage({ id: "feature.terms.account.accept", defaultMessage: "Accept terms" })}
      pending={accept.isPending}
      error={termsSaveError(accept.error, formatMessage, {
        id: "feature.terms.account.error",
        defaultMessage: "The terms were not accepted. Try again.",
      })}
    />
  );
}
