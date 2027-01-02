import type { OwnerRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SettingRow } from "@/components/setting-row";
import { ChangePasswordDialog } from "@/features/auth/ui/change-password-dialog";
import { useFormatters } from "@/hooks/use-formatters";
import { settingRowsClass } from "@/lib/setting-rows";

/** How the owner gets in: the password and when they last signed in. */
export function AccessPanel({ me }: { me: OwnerRead }): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const [changing, setChanging] = useState(false);

  return (
    <Frame className="shadow-card">
      <FrameHeader>
        <FrameTitle>
          <h2>{formatMessage({ id: "page.profile.access.title", defaultMessage: "Access" })}</h2>
        </FrameTitle>
      </FrameHeader>
      <FramePanel className="py-0">
        <div className={settingRowsClass}>
          <SettingRow
            title={formatMessage({ id: "page.profile.access.password", defaultMessage: "Password" })}
            description={
              me.last_login
                ? formatMessage(
                    { id: "page.profile.access.lastSignIn", defaultMessage: "You last signed in {when}." },
                    { when: formatWhen(me.last_login) },
                  )
                : undefined
            }
          >
            <Button type="button" variant="secondary" size="xs" onClick={() => setChanging(true)}>
              {formatMessage({ id: "page.profile.changePassword", defaultMessage: "Change password" })}
            </Button>
          </SettingRow>
        </div>
      </FramePanel>
      <DialogPresence>{changing ? <ChangePasswordDialog onClose={() => setChanging(false)} /> : null}</DialogPresence>
    </Frame>
  );
}
