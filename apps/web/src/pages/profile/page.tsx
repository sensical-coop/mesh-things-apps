import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useNavigate } from "@tanstack/react-router";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SettingRow } from "@/components/setting-row";
import { ApiKeysPanel } from "@/features/api-key/ui/api-keys-panel";
import { AccessPanel } from "@/features/auth/ui/access-panel";
import { DeleteAccountDialog } from "@/features/auth/ui/delete-account-dialog";
import { NotificationsPanel } from "@/features/auth/ui/notifications-panel";
import { ProfileForm } from "@/features/auth/ui/profile-form";
import { useMe } from "@/features/auth/use-me";
import { OperatorBox } from "@/features/operator-request/ui/operator-box";
import { useMyPlanQuery } from "@/features/plan/queries";
import { PlanPanel } from "@/features/plan/ui/plan-panel";
import { AccountTermsPanel } from "@/features/terms/ui/account-terms-panel";
import { routes } from "@/router";
import { ProfileHeading } from "./profile-heading";
import { ProfileRail } from "./profile-rail";
import { PROFILE_SECTIONS } from "./sections";

export function ProfilePage(): ReactElement | null {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { me } = useMe();
  const [tab] = useQueryState("tab", parseAsStringLiteral(PROFILE_SECTIONS).withDefault("account"));
  const plan = useMyPlanQuery();
  // A plan that did not load keeps its section, which says so and offers to try again.
  const hasPlan = plan.data ? plan.data.limits_enabled : plan.isError;
  // Where the account has no limits there is no Plan section, so its address opens the first one.
  const section = tab === "plan" && !hasPlan && !plan.isLoading ? "account" : tab;
  const [deleteOpen, setDeleteOpen] = useState(false);

  // The console shell shows its pages only once `me` is known.
  if (!me) {
    return null;
  }

  return (
    <>
      <div className="mx-auto w-full max-w-5xl">
        <ProfileHeading me={me} />
        <div className="flex flex-col gap-6 @3xl/page:flex-row">
          <ProfileRail section={section} hasPlan={hasPlan} />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {section === "account" ? (
              <>
                <Frame className="shadow-card">
                  <FrameHeader>
                    <FrameTitle>
                      <h2>{formatMessage({ id: "page.profile.panel.title", defaultMessage: "Account" })}</h2>
                    </FrameTitle>
                  </FrameHeader>
                  <FramePanel>
                    <ProfileForm me={me} />
                  </FramePanel>
                  <AccountTermsPanel />
                </Frame>
                {/* The Plan section has it, where there is one. */}
                {hasPlan || plan.isLoading ? null : <OperatorBox />}
                <Frame variant="danger" className="shadow-card">
                  <FrameHeader>
                    <FrameTitle className="text-text-error-primary">
                      <h2>{formatMessage({ id: "page.profile.dangerZone.title", defaultMessage: "Danger zone" })}</h2>
                    </FrameTitle>
                  </FrameHeader>
                  <FramePanel>
                    <SettingRow
                      title={formatMessage({ id: "page.profile.dangerZone.delete", defaultMessage: "Delete account" })}
                      description={
                        // The secondary grey falls under 4.5:1 on the red tint.
                        <span className="text-text-primary">
                          {formatMessage({
                            id: "page.profile.dangerZone.description",
                            defaultMessage: "Deletes your account, meshes, devices and readings. This can't be undone.",
                          })}
                        </span>
                      }
                    >
                      <Button type="button" variant="danger" size="xs" onClick={() => setDeleteOpen(true)}>
                        {formatMessage({ id: "page.profile.dangerZone.delete", defaultMessage: "Delete account" })}
                      </Button>
                    </SettingRow>
                  </FramePanel>
                </Frame>
              </>
            ) : null}
            {section === "plan" ? <PlanPanel /> : null}
            {section === "access" ? <AccessPanel me={me} /> : null}
            {section === "notifications" ? <NotificationsPanel me={me} /> : null}
            {section === "api-keys" ? <ApiKeysPanel /> : null}
          </div>
        </div>
      </div>
      <DialogPresence>
        {deleteOpen ? (
          <DeleteAccountDialog
            onClose={() => setDeleteOpen(false)}
            onDeleted={() => navigate({ to: routes.login, search: { accountDeleted: true } })}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
