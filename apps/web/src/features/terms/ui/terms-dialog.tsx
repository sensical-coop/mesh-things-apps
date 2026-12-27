import type { TermsKind } from "@mtt/domain/terms/Terms";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { termsEnforcedFrom, termsLocale } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useTermsQuery } from "@/features/terms/queries";
import { TermsChecklist } from "@/features/terms/ui/terms-checklist";
import { useTermsSelection } from "@/features/terms/use-terms-selection";
import { readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type TermsDialogProps = {
  kind: TermsKind;
  onClose: () => void;
  /**
   * What was accepted, or `null` when this instance asks for no terms (the route
   * answered 404): carry on without sending any.
   */
  onAccepted: (acceptance: TermsAcceptance | null) => void;
  acceptLabel?: string;
  /** While the caller saves the acceptance (renewals). */
  pending?: boolean;
  /** Why the caller's save failed, if it did. */
  error?: string | null;
};

export function TermsDialog({
  kind,
  onClose,
  onAccepted,
  acceptLabel,
  pending = false,
  error = null,
}: TermsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const terms = useTermsQuery(kind);
  // A self-hosted instance with terms switched off answers 404: nothing to accept.
  const notRequired =
    termsEnforcedFrom({
      loaded: terms.data !== undefined,
      errorStatus: terms.error ? readApiError(terms.error).status : undefined,
    }) === false;

  const selection = useTermsSelection(terms.data);
  const canAccept = (notRequired || selection.all) && !pending;

  function accept() {
    if (notRequired) {
      onAccepted(null);
    } else if (terms.data) {
      onAccepted({ version: terms.data.version, locale: termsLocale(terms.data.locale) });
    }
  }

  return (
    <Modal
      title={terms.data?.title ?? formatMessage({ id: "feature.terms.dialog.loadingTitle", defaultMessage: "Terms" })}
      description={terms.data?.description}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        {terms.isPending ? <SkeletonRows /> : null}
        {terms.error && notRequired ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.terms.dialog.notRequired",
              defaultMessage: "This instance doesn't ask for terms. Continue.",
            })}
          </StatusCopy>
        ) : terms.error ? (
          <ErrorCopy>
            {formatMessage({
              id: "feature.terms.dialog.loadError",
              defaultMessage: "The terms didn't load and they can't be accepted yet. Try again.",
            })}
          </ErrorCopy>
        ) : null}
        {terms.data ? (
          <TermsChecklist
            terms={terms.data}
            kind={kind}
            accepted={selection.accepted}
            onToggle={selection.toggle}
            idPrefix={`terms-${kind}`}
          />
        ) : null}
        {error ? <StatusCopy>{error}</StatusCopy> : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.terms.dialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="button" size="xs" disabled={!canAccept} onClick={accept}>
            {pending
              ? formatMessage({ id: "feature.terms.dialog.saving", defaultMessage: "Saving" })
              : notRequired
                ? formatMessage({ id: "feature.terms.dialog.continue", defaultMessage: "Continue" })
                : (acceptLabel ??
                  formatMessage({ id: "feature.terms.dialog.accept", defaultMessage: "Accept and continue" }))}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
