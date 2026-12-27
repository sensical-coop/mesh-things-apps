import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { termsFields } from "@/features/terms/model";
import type { TermsFields } from "@/features/terms/model";
import { termsRepository } from "@/features/terms/repository";
import type { RenewKind, TermsRenewed } from "@/features/terms/repository";
import { termsSaveError } from "@/features/terms/terms-save-error";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";

// A 502 means the terms were saved but what they pause could not be restarted.
const RESUME_FAILED: Record<RenewKind, MessageDescriptor> = defineMessages({
  mesh: {
    id: "feature.mesh.renew.resumeFailed",
    defaultMessage: "The mesh's gateways could not be resumed, so the terms were not renewed. Try again.",
  },
  source: {
    id: "feature.source.renew.bridgeFailed",
    defaultMessage: "The bridge could not be restarted, so the terms were not renewed. Try again.",
  },
  sink: {
    id: "feature.sink.renew.brokerFailed",
    defaultMessage: "The broker could not resume the sink, so the terms were not renewed. Try again.",
  },
});

export type RenewTermsDialogProps<K extends RenewKind> = {
  kind: K;
  /** What is being renewed; the dialog is open while this is set. */
  entity: { id: string; name: string } | null;
  onClose: () => void;
  onRenewed?: (renewed: TermsRenewed[K]) => void;
};

/** Accept the current terms again: resumes a paused mesh, source or sink and cancels its pending deletion. */
export function RenewTermsDialog<K extends RenewKind>({
  kind,
  entity,
  onClose,
  onRenewed,
}: RenewTermsDialogProps<K>): ReactElement {
  const { formatMessage } = useIntl();
  const renew = useMutation({
    mutationKey: ["terms", "renew", kind],
    mutationFn: ({ id, data }: { id: string; data: TermsFields }) => termsRepository.renew[kind](id, data),
    onSuccess: (renewed) => {
      onRenewed?.(renewed);
      close();
    },
  });

  function close() {
    renew.reset();
    onClose();
  }

  return (
    <TermsDialog
      open={entity !== null}
      kind={kind}
      onClose={close}
      onAccepted={(acceptance) =>
        // No terms on this instance: nothing to renew.
        !acceptance ? close() : entity && renew.mutate({ id: entity.id, data: termsFields(acceptance) })
      }
      acceptLabel={
        entity
          ? formatMessage({ id: "feature.terms.renew.accept", defaultMessage: "Renew {name}" }, { name: entity.name })
          : undefined
      }
      pending={renew.isPending}
      error={termsSaveError(
        renew.error,
        formatMessage,
        { id: "feature.terms.renew.error", defaultMessage: "The terms were not renewed. Try again." },
        RESUME_FAILED[kind],
      )}
    />
  );
}
