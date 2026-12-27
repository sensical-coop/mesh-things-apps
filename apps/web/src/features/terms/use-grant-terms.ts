import { TermsStanding } from "@mtt/domain/terms/status";
import { useState } from "react";
import { grantTermsStanding } from "@/features/terms/model";
import type { GrantTermsRow, TermsAcceptance } from "@/features/terms/model";
import { useTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";

/**
 * What the source and sink lists do with grant terms. A self-hosted instance asks for none
 * (`enforced` false): no terms step, column or renewals. `termsDialog` and `createDialog` are the
 * props of the two dialogs that make a new one, the terms step and then the form: each is `null`
 * while its step is not showing. The acceptance is asked anew for every grant created.
 */
export function useGrantTerms(kind: "source" | "sink", rows: ReadonlyArray<GrantTermsRow>) {
  const enforcedOrUnknown = useTermsEnforced();
  const enforced = enforcedOrUnknown !== false;
  const version = useTermsQuery(kind, enforcedOrUnknown === true).data?.version;
  const [step, setStep] = useState<"terms" | { acceptance: TermsAcceptance | null } | null>(null);
  const close = () => setStep(null);

  return {
    enforced,
    version,
    showRenewal: enforced && rows.some((row) => grantTermsStanding(row, version) !== TermsStanding.Ok),
    startCreate: () => setStep(enforced ? "terms" : { acceptance: null }),
    termsDialog:
      step === "terms"
        ? { kind, onClose: close, onAccepted: (acceptance: TermsAcceptance | null) => setStep({ acceptance }) }
        : null,
    createDialog: step !== null && step !== "terms" ? { termsAcceptance: step.acceptance, onClose: close } : null,
  };
}
