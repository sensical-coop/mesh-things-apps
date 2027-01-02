import type { Export, ExportRequest } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { exportRepository } from "@/features/export/repository";
import { readApiError } from "@/lib/api-errors";

export type RequestExportState = {
  request: (meshId: string, body: ExportRequest) => void;
  pending: boolean;
  /** The export the last request created or found already building. */
  created: Export | undefined;
  /** Why the last request was refused, in the user's language where we know the reason. */
  error: string | undefined;
  /** What to tell while the owner's other download is still being built: the API takes one at a time. */
  busyMessage: string;
  /** Clears the refusal. `created` stays until the next request. */
  reset: () => void;
};

export function useRequestExport(): RequestExportState {
  const { formatMessage } = useIntl();
  const mutation = useMutation(exportRepository.create());

  const refusal = mutation.error ? readApiError(mutation.error) : undefined;
  const busyMessage = formatMessage({
    id: "feature.export.error.busy",
    defaultMessage: "You already have a download being prepared. Request this one once it's ready.",
  });
  let error: string | undefined;
  if (refusal) {
    if (refusal.status === 429) {
      error = busyMessage;
    } else if (refusal.status === 404 && refusal.detail === "Not found") {
      error = formatMessage({
        id: "feature.export.error.unavailable",
        defaultMessage: "Downloads are not available on this instance. Ask the administrator to set up object storage.",
      });
    } else {
      error =
        Object.values(refusal.fields)[0] ??
        refusal.detail ??
        formatMessage({
          id: "feature.export.error.generic",
          defaultMessage: "We couldn't request the download. Try again.",
        });
    }
  }

  return {
    request: (meshId, body) => mutation.mutate({ meshId, data: body }),
    pending: mutation.isPending,
    created: mutation.data,
    error,
    busyMessage,
    reset: () => {
      if (mutation.isError) {
        mutation.reset();
      }
    },
  };
}
