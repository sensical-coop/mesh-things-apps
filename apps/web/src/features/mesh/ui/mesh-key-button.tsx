import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Popover, PopoverContent, PopoverTrigger } from "@mtt/ui/vendor/shadcn/popover";
import { RiEyeLine, RiEyeOffLine, RiFileCopyLine, RiKey2Line } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** The channel's pre-shared key, which a node needs to join the mesh, behind a header button. */
export function MeshKeyButton({ psk }: { psk: string }): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.psk.title", defaultMessage: "Channel key" });

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button type="button" size="xs" variant="secondary" leadingIcon={RiKey2Line}>
            {title}
          </Button>
        }
      />
      <PopoverContent
        className="oa-squircle w-96 max-w-[calc(100vw-2rem)] gap-2 border border-separator-border bg-background-primary-default p-4 text-text-primary shadow-dropdown"
        align="end"
      >
        <p className="text-body-medium text-text-primary">{title}</p>
        <p className="text-caption-1-regular text-text-tertiary">
          {formatMessage({
            id: "page.meshes.detail.psk.hint",
            defaultMessage: "The pre-shared key a node needs to join this channel.",
          })}
        </p>
        <PskReveal value={psk} />
      </PopoverContent>
    </Popover>
  );
}

// Opened with the popover, closed with it: the key is hidden again each time.
function PskReveal({ value }: { value: string }): ReactElement {
  const { formatMessage } = useIntl();
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="oa-arrive flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <code className="min-w-0 font-mono text-body-2-regular break-all text-text-primary">
        {shown ? value : "••••••••"}
      </code>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="secondary"
          size="xs"
          leadingIcon={shown ? RiEyeOffLine : RiEyeLine}
          onClick={() => setShown((v) => !v)}
        >
          {shown
            ? formatMessage({ id: "page.meshes.detail.psk.hide", defaultMessage: "Hide" })
            : formatMessage({ id: "page.meshes.detail.psk.show", defaultMessage: "Show" })}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          leadingIcon={RiFileCopyLine}
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => setCopied(true));
          }}
        >
          {copied
            ? formatMessage({ id: "page.meshes.detail.psk.copied", defaultMessage: "Copied" })
            : formatMessage({ id: "page.meshes.detail.psk.copy", defaultMessage: "Copy" })}
        </Button>
      </div>
    </div>
  );
}
