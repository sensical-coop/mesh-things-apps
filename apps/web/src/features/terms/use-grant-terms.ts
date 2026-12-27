import { TermsStanding } from "@mtt/domain/terms/status";
import { useState } from "react";
import { grantTermsStanding } from "@/features/terms/model";
import type { GrantTermsRow, TermsAcceptance } from "@/features/terms/model";
import { useTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";

/**
 * What the source and sink lists do with grant terms. A self-hosted instance asks for none
 * (`enforced` false): no terms step, column or renewals. `termsDialog` and `createDialog`
 * are the props of the two dialogs that make a new one: the terms step, then the form.
 * The acceptance is asked anew for every grant created; the last one stays until then, so the form keeps its text while it fades.
 */
export function useGrantTerms(kind: "source" | "sink", rows: ReadonlyArray<GrantTermsRow>) {
  const enforcedOrUnknown = useTermsEnforced();
  const enforced = enforcedOrUnknown !== false;
  // The current version, to tell a grant accepted under older terms.
  const version = useTermsQuery(kind, enforcedOrUnknown === true).data?.version;
  const [termsOpen, setTermsOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [acceptance, setAcceptance] = useState<TermsAcceptance | null>(null);

  return {
    enforced,
    version,
    // Terms in order are the norm, so the renewal column is there only when a grant needs it.
    showRenewal: enforced && rows.some((row) => grantTermsStanding(row, version) !== TermsStanding.Ok),
    startCreate: () => {
      if (enforced) {
        setTermsOpen(true);
      } else {
        setAcceptance(null);
        setCreating(true);
      }
    },
    termsDialog: {
      open: termsOpen,
      kind,
      onClose: () => setTermsOpen(false),
      onAccepted: (accepted: TermsAcceptance | null) => {
        setTermsOpen(false);
        setAcceptance(accepted);
        setCreating(true);
      },
    },
    createDialog: {
      open: creating,
      termsAcceptance: acceptance,
      onClose: () => setCreating(false),
    },
  };
}
