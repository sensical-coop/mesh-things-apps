import { TermsStanding } from "@mtt/domain/terms/status";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type TermsStandingLabelProps = {
  standing: TermsStanding;
};

/** Nothing when the terms are in order; otherwise why they need accepting again. */
export function TermsStandingLabel({ standing }: TermsStandingLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (standing === TermsStanding.Ok) {
    return null;
  }
  const shown = {
    expiring: {
      tone: "warning",
      label: formatMessage({ id: "feature.terms.standing.expiring", defaultMessage: "Renew soon" }),
    },
    outdated: {
      tone: "warning",
      label: formatMessage({ id: "feature.terms.standing.outdated", defaultMessage: "Terms changed" }),
    },
    none: {
      tone: undefined,
      label: formatMessage({ id: "feature.terms.standing.none", defaultMessage: "Not accepted" }),
    },
    lapsed: {
      tone: "error",
      label: formatMessage({ id: "feature.terms.standing.lapsed", defaultMessage: "Lapsed" }),
    },
  } as const;
  return <StateLabel tone={shown[standing].tone}>{shown[standing].label}</StateLabel>;
}
