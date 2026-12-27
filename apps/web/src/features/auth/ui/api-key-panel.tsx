import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { RotateApiKeyDialog } from "@/features/auth/ui/rotate-api-key-dialog";

/** The console signs in with a session; the key is only for scripts and gateways, so it is generated on demand. */
export function ApiKeyPanel(): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);

  return (
    <Frame className="shadow-card">
      <FrameHeader>
        <FrameTitle>{formatMessage({ id: "feature.auth.apiKey.title", defaultMessage: "API key" })}</FrameTitle>
        <FrameDescription>
          {formatMessage({
            id: "feature.auth.apiKey.description",
            defaultMessage: "Your API key can be used to access the REST API.",
          })}
        </FrameDescription>
      </FrameHeader>
      <FramePanel>
        <Button type="button" variant="secondary" size="xs" onClick={() => setOpen(true)}>
          {formatMessage({ id: "feature.auth.apiKey.generate", defaultMessage: "Generate new key" })}
        </Button>
      </FramePanel>
      <DialogPresence>{open ? <RotateApiKeyDialog onClose={() => setOpen(false)} /> : null}</DialogPresence>
    </Frame>
  );
}
