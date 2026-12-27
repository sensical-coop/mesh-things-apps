import { defineMessages } from "react-intl";
import type { IntlShape, MessageDescriptor } from "react-intl";
import { formLevelMessage, readApiError } from "@/lib/api-errors";

const OUTDATED = defineMessages({
  outdated: {
    id: "feature.terms.renew.outdated",
    defaultMessage: "The terms changed while you were reading. Close and open them again.",
  },
});

/** Why saving an acceptance failed, or `null` when it didn't. `bridgeFailed` answers a 502 where the save also restarts something. */
export function termsSaveError(
  error: unknown,
  formatMessage: IntlShape["formatMessage"],
  fallback: MessageDescriptor,
  bridgeFailed?: MessageDescriptor,
): string | null {
  if (!error) {
    return null;
  }
  const failure = readApiError(error);
  if (failure.fields.terms_version) {
    return formatMessage(OUTDATED.outdated);
  }
  if (bridgeFailed && failure.status === 502) {
    return formatMessage(bridgeFailed);
  }
  return formLevelMessage(error) ?? formatMessage(fallback);
}
