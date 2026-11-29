import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactElement } from "react";
import { defineMessages, type MessageDescriptor, useIntl } from "react-intl";
import { formLevelMessage, readApiError } from "@/lib/api-errors";
import type { TermsLocale } from "@mtt/domain/terms/Terms";
import { termsRepository, type RenewKind, type TermsRenewed } from "@/features/terms/repository";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";

// A 502 means the terms were saved but what they pause could not be restarted.
const RESUME_FAILED = defineMessages({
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
  /** Queries to refetch once the renewal is saved. */
  refresh: readonly QueryKey[];
  onClose: () => void;
  onRenewed?: (renewed: TermsRenewed[K]) => void;
};

/** Accept the current terms again: resumes a paused mesh, source or sink and cancels its pending deletion. */
export function RenewTermsDialog<K extends RenewKind>({
  kind,
  entity,
  refresh,
  onClose,
  onRenewed,
}: RenewTermsDialogProps<K>): ReactElement {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const renew = useMutation({
    mutationKey: ["terms", "renew", kind],
    mutationFn: ({ id, data }: { id: string; data: { terms_version: string; terms_locale: TermsLocale } }) =>
      termsRepository.renew[kind](id, data) as Promise<TermsRenewed[K]>,
    onSuccess: async (renewed) => {
      await Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onRenewed?.(renewed);
      close();
    },
  });
  const failure = renew.error ? readApiError(renew.error) : null;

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
        !acceptance
          ? close()
          : entity &&
            renew.mutate({
              id: entity.id,
              data: { terms_version: acceptance.version, terms_locale: acceptance.locale },
            })
      }
      acceptLabel={
        entity
          ? formatMessage({ id: "feature.terms.renew.accept", defaultMessage: "Renew {name}" }, { name: entity.name })
          : undefined
      }
      pending={renew.isPending}
      error={
        failure
          ? failure.fields.terms_version
            ? formatMessage({
                id: "feature.terms.renew.outdated",
                defaultMessage: "The terms changed while you were reading. Close and open them again.",
              })
            : failure.status === 502
              ? formatMessage(RESUME_FAILED[kind] as MessageDescriptor)
              : (formLevelMessage(renew.error) ??
                formatMessage({ id: "feature.terms.renew.error", defaultMessage: "The terms were not renewed. Try again." }))
          : null
      }
    />
  );
}
