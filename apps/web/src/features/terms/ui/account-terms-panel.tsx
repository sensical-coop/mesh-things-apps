import { TermsStanding } from "@mtt/domain/terms/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DetailItem } from "@/components/detail-item";
import { DialogPresence } from "@/components/dialog-presence";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { AcceptAccountTermsDialog } from "@/features/terms/ui/accept-account-terms-dialog";
import { TermsStandingLabel } from "@/features/terms/ui/terms-standing-label";
import { useAccountTermsStanding } from "@/features/terms/use-account-terms-standing";

/** Profile: the account terms accepted at signup. Mesh and source terms live on each mesh and source. */
export function AccountTermsPanel(): ReactElement | null {
  const { formatMessage, formatDate } = useIntl();
  const { me } = useMe();
  const standing = useAccountTermsStanding();
  const [open, setOpen] = useState(false);
  if (!standing) {
    return null;
  }

  const accepted = standing !== TermsStanding.None && me?.terms_accepted_version;
  const notice =
    standing === TermsStanding.Outdated
      ? formatMessage({
          id: "feature.terms.account.outdated",
          defaultMessage: "The Terms of Use or Privacy Policy changed since you accepted them. Accept the new version.",
        })
      : standing === TermsStanding.None
        ? formatMessage({
            id: "feature.terms.account.none",
            defaultMessage: "There's no acceptance of the terms on record for this account.",
          })
        : null;

  return (
    <>
      <Frame className="shadow-card">
        <FrameHeader>
          <FrameTitle className="flex items-center gap-2">
            {formatMessage({ id: "feature.terms.panel.title", defaultMessage: "Terms" })}
            <TermsStandingLabel standing={standing} />
          </FrameTitle>
        </FrameHeader>
        <FramePanel>
          <div className="flex flex-col gap-4">
            {accepted ? (
              <dl className="grid gap-3 @xl:grid-cols-3">
                <DetailItem
                  label={formatMessage({ id: "feature.terms.account.document", defaultMessage: "Document" })}
                  value={formatMessage({
                    id: "feature.terms.account.documentValue",
                    defaultMessage: "Terms of Use and Privacy Policy",
                  })}
                />
                <DetailItem
                  label={formatMessage({ id: "feature.terms.account.version", defaultMessage: "Version" })}
                  value={<span className="font-mono">{me?.terms_accepted_version}</span>}
                />
                <DetailItem
                  label={formatMessage({ id: "feature.terms.account.acceptedOn", defaultMessage: "Accepted on" })}
                  value={me?.terms_accepted_at ? formatDate(me.terms_accepted_at, { dateStyle: "long" }) : "—"}
                />
              </dl>
            ) : null}
            {notice ? <StatusCopy>{notice}</StatusCopy> : null}
            {standing === TermsStanding.Ok ? null : (
              <div>
                <Button type="button" size="xs" onClick={() => setOpen(true)}>
                  {formatMessage({ id: "feature.terms.account.review", defaultMessage: "Review and accept" })}
                </Button>
              </div>
            )}
          </div>
        </FramePanel>
      </Frame>
      <DialogPresence>{open ? <AcceptAccountTermsDialog onClose={() => setOpen(false)} /> : null}</DialogPresence>
    </>
  );
}
