import { useState } from "react";
import type { ReactElement } from "react";
import { DialogPresence } from "@/components/dialog-presence";
import { termsFields } from "@/features/terms/model";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";

/**
 * Holds a request body until the mesh terms are accepted: `hold` opens the terms dialog, and
 * accepting calls `submit` with the body plus what was accepted (nothing on an instance with no terms).
 */
export function useTermsGate<T extends object>(
  acceptLabel: string,
  submit: (data: T) => void,
): { hold: (data: T) => void; dialog: ReactElement } {
  const [held, setHeld] = useState<T | null>(null);
  const dialog = (
    <DialogPresence>
      {held ? (
        <TermsDialog
          kind="mesh"
          onClose={() => setHeld(null)}
          acceptLabel={acceptLabel}
          onAccepted={(acceptance) => {
            submit(acceptance ? { ...held, ...termsFields(acceptance) } : held);
            setHeld(null);
          }}
        />
      ) : null}
    </DialogPresence>
  );
  return { hold: setHeld, dialog };
}
