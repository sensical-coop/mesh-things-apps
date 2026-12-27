import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SkeletonFields } from "@/components/skeleton-fields";
import { useMeQuery } from "@/features/auth/queries";
import { ApiKeyPanel } from "@/features/auth/ui/api-key-panel";
import { ChangePasswordDialog } from "@/features/auth/ui/change-password-dialog";
import { DeleteAccountDialog } from "@/features/auth/ui/delete-account-dialog";
import { NotificationsPanel } from "@/features/auth/ui/notifications-panel";
import { ProfileForm } from "@/features/auth/ui/profile-form";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { OperatorRolePanel } from "@/features/operator-request/ui/operator-role-panel";
import { PlanPanel } from "@/features/plan/ui/plan-panel";
import { AccountTermsPanel } from "@/features/terms/ui/account-terms-panel";
import { pageHeadingClass } from "@/lib/page-heading";
import { routes } from "@/router";

export function ProfilePage(): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const me = useMeQuery();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <>
      <div className={pageHeadingClass}>
        <h1 className="min-w-0 text-title-2-semibold text-text-primary">
          {formatMessage(CONSOLE_PAGES.profile.title)}
        </h1>
      </div>
      <div className="flex max-w-3xl flex-col gap-6">
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle>{formatMessage({ id: "page.profile.panel.title", defaultMessage: "Account" })}</FrameTitle>
          </FrameHeader>
          <FramePanel>
            {me.isPending ? (
              <SkeletonFields fields={2} />
            ) : (
              <ProfileForm me={me.data} onChangePassword={() => setPasswordOpen(true)} />
            )}
          </FramePanel>
        </Frame>
        <DialogPresence>
          {passwordOpen ? <ChangePasswordDialog onClose={() => setPasswordOpen(false)} /> : null}
        </DialogPresence>
        <ApiKeyPanel />
        <AccountTermsPanel />
        <PlanPanel />
        <OperatorRolePanel />
        <NotificationsPanel />
        <Frame variant="danger" className="shadow-card">
          <FrameHeader>
            <FrameTitle className="text-text-error-primary">
              {formatMessage({ id: "page.profile.dangerZone.title", defaultMessage: "Danger zone" })}
            </FrameTitle>
            <FrameDescription>
              {formatMessage({
                id: "page.profile.dangerZone.description",
                defaultMessage:
                  "Delete your account and all its data, including meshes, devices and readings. This can't be undone.",
              })}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <Button type="button" variant="danger" size="xs" onClick={() => setDeleteOpen(true)}>
              {formatMessage({ id: "page.profile.dangerZone.delete", defaultMessage: "Delete account" })}
            </Button>
          </FramePanel>
        </Frame>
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
