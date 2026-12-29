import type { OwnerRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { RouterButtonLink } from "@/components/router-button-link";
import { SettingRow } from "@/components/setting-row";
import { isOperator } from "@/features/auth/principal";
import { ChangePasswordDialog } from "@/features/auth/ui/change-password-dialog";
import { RotateApiKeyDialog } from "@/features/auth/ui/rotate-api-key-dialog";
import { useFormatters } from "@/hooks/use-formatters";
import { settingRowsClass } from "@/lib/setting-rows";
import { routes } from "@/router";

/** How the owner gets in (password, API key) and what the operator role opens. Members ask for the role further down. */
export function AccessPanel({ me }: { me: OwnerRead }): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const [dialog, setDialog] = useState<"password" | "apiKey" | null>(null);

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
            <Button type="button" variant="secondary" size="xs" onClick={() => setDialog("password")}>
              {formatMessage({ id: "page.profile.changePassword", defaultMessage: "Change password" })}
            </Button>
          </SettingRow>
          {/* The console signs in with a session; the key is only for scripts and gateways, so it is generated on demand. */}
          <SettingRow
            title={formatMessage({ id: "feature.auth.apiKey.title", defaultMessage: "API key" })}
            description={formatMessage({
              id: "feature.auth.apiKey.description",
              defaultMessage: "Use it to access the REST API.",
            })}
          >
            <Button type="button" variant="secondary" size="xs" onClick={() => setDialog("apiKey")}>
              {formatMessage({ id: "feature.auth.apiKey.generate", defaultMessage: "Generate new key" })}
            </Button>
          </SettingRow>
          {isOperator(me) ? (
            <SettingRow
              title={formatMessage({ id: "feature.operatorRequest.panel.title", defaultMessage: "Operator role" })}
              description={formatMessage({
                id: "feature.operatorRequest.panel.operatorDescription",
                defaultMessage: "As an operator you can add sources, forward data and store it in S3.",
              })}
            >
              <RouterButtonLink to={routes.sources} size="xs" variant="secondary">
                {formatMessage({ id: "feature.operatorRequest.panel.openSources", defaultMessage: "Open sources" })}
              </RouterButtonLink>
            </SettingRow>
          ) : null}
        </div>
      </FramePanel>
      <DialogPresence>
        {dialog === "password" ? <ChangePasswordDialog onClose={() => setDialog(null)} /> : null}
      </DialogPresence>
      <DialogPresence>
        {dialog === "apiKey" ? <RotateApiKeyDialog onClose={() => setDialog(null)} /> : null}
      </DialogPresence>
    </Frame>
  );
}
