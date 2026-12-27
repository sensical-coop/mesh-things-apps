import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiAddLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { useMe } from "@/features/auth/use-me";
import { CreateMeshDialog } from "@/features/mesh/ui/create-mesh-dialog";
import type { CreateMeshStart } from "@/features/mesh/ui/create-mesh-dialog";
import { MeshOriginDialog } from "@/features/mesh/ui/mesh-origin-dialog";
import { useSourcesQuery } from "@/features/source/queries";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";

/**
 * The "Create mesh" button and what follows it: operators with sources first pick where
 * the traffic comes from; the default broker then asks for the mesh terms, accepted anew
 * for each mesh; then the form.
 */
export function CreateMeshFlow(): ReactElement {
  const { formatMessage } = useIntl();
  const { isOperator } = useMe();
  const sources = useSourcesQuery(isOperator);
  const termsEnforced = useTermsEnforced() !== false;
  const [step, setStep] = useState<"origin" | "terms" | null>(null);
  const [start, setStart] = useState<CreateMeshStart | null>(null);

  function begin() {
    // With no terms, the origin step has nothing to decide: the form's select covers it.
    if (!termsEnforced) {
      setStart({ sourceId: null, termsAcceptance: null });
    } else {
      setStep(isOperator && (sources.data?.length ?? 0) > 0 ? "origin" : "terms");
    }
  }

  return (
    <>
      <Button type="button" size="xs" leadingIcon={RiAddLine} onClick={begin}>
        {formatMessage({ id: "page.meshes.list.createMesh", defaultMessage: "Create mesh" })}
      </Button>
      <DialogPresence>
        {step === "origin" ? (
          <MeshOriginDialog
            sources={sources.data ?? []}
            onClose={() => setStep(null)}
            onChoose={(sourceId) => {
              if (sourceId === null) {
                setStep("terms");
              } else {
                setStep(null);
                setStart({ sourceId, termsAcceptance: null });
              }
            }}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {step === "terms" ? (
          <TermsDialog
            kind="mesh"
            onClose={() => setStep(null)}
            onAccepted={(acceptance) => {
              setStep(null);
              setStart({ sourceId: null, termsAcceptance: acceptance });
            }}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {start ? <CreateMeshDialog start={start} onClose={() => setStart(null)} /> : null}
      </DialogPresence>
    </>
  );
}
