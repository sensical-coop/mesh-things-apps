import type { Mesh } from "@mtt/contracts";
import { TermsStanding } from "@mtt/domain/terms/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useState } from "react";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { StatusCopy } from "@/components/status-copy";
import { meshTitle } from "@/features/mesh/model";
import { NoticeBar } from "@/features/terms/ui/notice-bar";
import { RenewTermsDialog } from "@/features/terms/ui/renew-terms-dialog";
import { useFormatters } from "@/hooks/use-formatters";

type Shown = Exclude<TermsStanding, typeof TermsStanding.Ok>;

const OWNER_MESSAGES: Record<Shown, MessageDescriptor> = defineMessages({
  lapsed: {
    id: "feature.mesh.terms.lapsed",
    defaultMessage:
      "This mesh's terms lapsed, so it stopped storing new data. What it stored will be deleted unless its terms are renewed soon.",
  },
  expiring: {
    id: "feature.mesh.terms.expiring",
    defaultMessage: "This mesh's terms lapse on {when}. Renew them to keep storing its data.",
  },
  outdated: {
    id: "feature.mesh.terms.outdated",
    defaultMessage: "The mesh terms changed since they were accepted for this mesh. Accept the new version.",
  },
  none: {
    id: "feature.mesh.terms.none",
    defaultMessage: "No terms have been accepted for this mesh yet.",
  },
});

const READER_MESSAGES: Record<Shown, MessageDescriptor> = defineMessages({
  lapsed: {
    id: "feature.mesh.terms.reader.lapsed",
    defaultMessage:
      "This mesh's terms lapsed, so it stopped storing new data. What it stored will be deleted unless its owner, {owner}, renews them soon.",
  },
  expiring: {
    id: "feature.mesh.terms.reader.expiring",
    defaultMessage: "This mesh's terms lapse on {when}. Only its owner, {owner}, can renew them.",
  },
  outdated: {
    id: "feature.mesh.terms.reader.outdated",
    defaultMessage:
      "The mesh terms changed since they were accepted for this mesh. Only its owner, {owner}, can accept the new version.",
  },
  none: {
    id: "feature.mesh.terms.reader.none",
    defaultMessage: "No terms have been accepted for this mesh yet. Only its owner, {owner}, can accept them.",
  },
});

export type MeshTermsNoticeProps = {
  mesh: Pick<Mesh, "id" | "label" | "channel_id" | "terms_expires_at">;
  standing: TermsStanding;
  /** Only the owner renews; superusers are told who can instead. */
  canRenew: boolean;
  ownerName: string;
};

/** On the mesh page when its terms need attention: lapsed, lapsing soon, changed, or never accepted. */
export function MeshTermsNotice({ mesh, standing, canRenew, ownerName }: MeshTermsNoticeProps): ReactElement | null {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const [open, setOpen] = useState(false);
  if (standing === TermsStanding.Ok) {
    return null;
  }
  const message = formatMessage((canRenew ? OWNER_MESSAGES : READER_MESSAGES)[standing], {
    when: mesh.terms_expires_at ? formatWhen(mesh.terms_expires_at) : "",
    owner: ownerName,
  });
  return (
    <NoticeBar>
      <StatusCopy className="text-text-primary">{message}</StatusCopy>
      {canRenew ? (
        <Button type="button" size="xs" onClick={() => setOpen(true)}>
          {formatMessage({ id: "feature.mesh.terms.renew", defaultMessage: "Renew terms" })}
        </Button>
      ) : null}
      <DialogPresence>
        {open ? (
          <RenewTermsDialog
            kind="mesh"
            entity={{ id: mesh.id, name: meshTitle(mesh) }}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </DialogPresence>
    </NoticeBar>
  );
}
