import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { termsFields } from "@/features/terms/model";
import { termsRepository } from "@/features/terms/repository";
import { termsSaveError } from "@/features/terms/terms-save-error";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";

export type AcceptAccountTermsDialogProps = {
  onClose: () => void;
};

/** Accept the current account terms, e.g. after they changed since signing up. */
export function AcceptAccountTermsDialog({ onClose }: AcceptAccountTermsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const accept = useMutation({
    ...termsRepository.acceptAccount(),
    onSuccess: onClose,
  });

  return (
    <TermsDialog
      kind="account"
      onClose={onClose}
      onAccepted={(acceptance) =>
        // No terms on this instance: nothing to accept.
        acceptance ? accept.mutate({ data: termsFields(acceptance) }) : onClose()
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
