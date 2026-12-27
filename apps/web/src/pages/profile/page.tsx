import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SettingRow } from "@/components/setting-row";
import { AccessPanel } from "@/features/auth/ui/access-panel";
import { AccountHeading } from "@/features/auth/ui/account-heading";
import { DeleteAccountDialog } from "@/features/auth/ui/delete-account-dialog";
import { NotificationsPanel } from "@/features/auth/ui/notifications-panel";
import { ProfileForm } from "@/features/auth/ui/profile-form";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { OperatorRolePanel } from "@/features/operator-request/ui/operator-role-panel";
import { AccountTermsPanel } from "@/features/terms/ui/account-terms-panel";
import { pageHeadingClass } from "@/lib/page-heading";
import { routes } from "@/router";

export function ProfilePage(): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { me } = useMe();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <div className={pageHeadingClass}>
        <h1 className="min-w-0 text-title-2-semibold text-text-primary">
          {formatMessage(CONSOLE_PAGES.profile.title)}
        </h1>
      </div>
      {/* The console shell shows its pages only once `me` is known. */}
      {me ? (
        <div className="flex max-w-3xl flex-col gap-6">
          <Frame className="shadow-card">
            <AccountHeading me={me} />
            <FramePanel>
              <ProfileForm me={me} />
            </FramePanel>
            <AccountTermsPanel />
          </Frame>
          <AccessPanel me={me} />
          <OperatorRolePanel />
          <NotificationsPanel me={me} />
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
        </div>
      ) : null}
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
