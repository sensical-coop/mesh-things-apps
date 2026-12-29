import { TermsStanding } from "@mtt/domain/terms/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FramePanel } from "@mtt/ui/vendor/reui/frame";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SettingRow } from "@/components/setting-row";
import { useMe } from "@/features/auth/use-me";
import { AcceptAccountTermsDialog } from "@/features/terms/ui/accept-account-terms-dialog";
import { TermsStandingLabel } from "@/features/terms/ui/terms-standing-label";
import { useAccountTermsStanding } from "@/features/terms/use-account-terms-standing";

/**
 * The account card's second panel: the account terms accepted at signup.
 * Mesh and source terms live on each mesh and source.
 */
export function AccountTermsPanel(): ReactElement | null {
  const { formatMessage, formatDate } = useIntl();
  const { me } = useMe();
  const standing = useAccountTermsStanding();
  const [open, setOpen] = useState(false);
  if (!standing) {
    return null;
  }

  const description =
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
        : formatMessage(
            { id: "feature.terms.account.record", defaultMessage: "Version {version}, accepted on {date}." },
            {
              version: me?.terms_accepted_version,
              date: me?.terms_accepted_at ? formatDate(me.terms_accepted_at, { dateStyle: "long" }) : "—",
            },
          );

  return (
    <FramePanel>
      <SettingRow
        title={
          <>
            {formatMessage({
              id: "feature.terms.account.documentValue",
              defaultMessage: "Terms of Use and Privacy Policy",
            })}
            <TermsStandingLabel standing={standing} />
          </>
        }
        description={description}
      >
        {standing === TermsStanding.Ok ? null : (
          <Button type="button" size="xs" onClick={() => setOpen(true)}>
            {formatMessage({ id: "feature.terms.account.review", defaultMessage: "Review and accept" })}
          </Button>
        )}
      </SettingRow>
      <DialogPresence>{open ? <AcceptAccountTermsDialog onClose={() => setOpen(false)} /> : null}</DialogPresence>
    </FramePanel>
  );
}
