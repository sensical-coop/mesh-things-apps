import { Button } from "@mtt/ui/components/base/buttons/button";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@mtt/ui/reui/frame";
import { useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { useIntl } from "react-intl";
import { SkeletonRows } from "@/components/skeleton-rows";
import { pageHeadingClass } from "@/lib/page-heading";
import { OperatorRolePanel } from "@/features/operator-request/ui/operator-role-panel";
import { AccountTermsPanel } from "@/features/terms/ui/account-terms-panel";
import { useMeQuery } from "@/features/auth/queries";
import { ApiKeyPanel } from "@/features/auth/ui/api-key-panel";
import { ChangePasswordDialog } from "@/features/auth/ui/change-password-dialog";
import { DeleteAccountDialog } from "@/features/auth/ui/delete-account-dialog";
import { NotificationsPanel } from "@/features/auth/ui/notifications-panel";
import { ProfileForm } from "@/features/auth/ui/profile-form";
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
        <h1 className="min-w-0 text-title-2-medium tracking-tight text-text-primary">
          {formatMessage({ id: "page.profile.title", defaultMessage: "Profile" })}
        </h1>
      </div>
      <div className="flex flex-col gap-6">
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle>{formatMessage({ id: "page.profile.panel.title", defaultMessage: "Account" })}</FrameTitle>
          </FrameHeader>
          <FramePanel>
            {me.isPending ? (
              <SkeletonRows />
            ) : (
              <ProfileForm key={me.data?.id} me={me.data} onChangePassword={() => setPasswordOpen(true)} />
            )}
          </FramePanel>
        </Frame>
        <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
        <ApiKeyPanel />
        <AccountTermsPanel />
        <OperatorRolePanel />
        <NotificationsPanel />
        <Frame className="shadow-card [--frame-border-color:color-mix(in_oklch,var(--color-border-error-default)_35%,transparent)] [--frame-panel-bg:var(--color-background-tertiary-error)] [--frame-panel-border-color:color-mix(in_oklch,var(--color-border-error-default)_30%,transparent)]">
          <FrameHeader>
            <FrameTitle className="text-text-error-primary">{formatMessage({ id: "page.profile.dangerZone.title", defaultMessage: "Danger zone" })}</FrameTitle>
            <FrameDescription>
              {formatMessage({
                id: "page.profile.dangerZone.description",
                defaultMessage: "Delete your account and all its data (including meshes, devices and readings). This can't be undone.",
              })}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <Button type="button" variant="danger" size="small" onClick={() => setDeleteOpen(true)}>
              {formatMessage({ id: "page.profile.dangerZone.delete", defaultMessage: "Delete account" })}
            </Button>
          </FramePanel>
        </Frame>
      </div>
      <DeleteAccountDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => navigate({ to: routes.login, search: { accountDeleted: true } })}
      />
    </>
  );
}
