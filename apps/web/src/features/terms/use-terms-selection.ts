import type { Terms } from "@mtt/contracts";
import { useState } from "react";
import { allStatementsAccepted } from "@/features/terms/model";
import { toggleIn } from "@/lib/toggle-in";

/** The statements ticked so far. `all` is true once every one the API sent is ticked. */
export function useTermsSelection(terms: Terms | undefined) {
  const [accepted, setAccepted] = useState<ReadonlySet<string>>(new Set());
  const statementIds = (terms?.statements ?? []).map((statement) => statement.id);
  return {
    accepted,
    all: allStatementsAccepted(statementIds, accepted),
    reset: () => setAccepted(new Set()),
    toggle: (id: string, checked: boolean) => setAccepted((current) => toggleIn(current, id, checked)),
  };
}
