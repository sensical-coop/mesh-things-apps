import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiCheckLine, RiEyeLine, RiEyeOffLine, RiFileCopyLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { useCopy } from "@/hooks/use-copy";

/** A row of a `<dl>`: a value to copy into another app. A secret one stays hidden until Show is pressed. */
export function CopyValue({
  label,
  value,
  secret = false,
}: {
  label: string;
  value: string;
  secret?: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [shown, setShown] = useState(!secret);
  const { copied, copy } = useCopy();
  const copyLabel = copied
    ? formatMessage({ id: "common.codeBlock.copied", defaultMessage: "Copied" })
    : formatMessage({ id: "common.codeBlock.copy", defaultMessage: "Copy {label}" }, { label });
  const showLabel = shown
    ? formatMessage({ id: "common.copyValue.hide", defaultMessage: "Hide {label}" }, { label })
    : formatMessage({ id: "common.copyValue.show", defaultMessage: "Show {label}" }, { label });

  return (
    <div className="flex min-w-0 items-center gap-3 py-2 ps-4 pe-2">
      <div className="min-w-0 flex-1">
        <dt className="text-caption-1-regular text-text-secondary">{label}</dt>
        <dd className="font-mono text-code break-all text-text-primary">{shown ? value : "••••••••"}</dd>
      </div>
      <div className="flex shrink-0 gap-1">
        {secret ? (
          <IconTooltip label={showLabel}>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              iconOnly
              leadingIcon={shown ? RiEyeOffLine : RiEyeLine}
              aria-label={showLabel}
              onClick={() => setShown((current) => !current)}
            />
          </IconTooltip>
        ) : null}
        <IconTooltip label={copyLabel}>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            iconOnly
            leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
            aria-label={copyLabel}
            onClick={() => copy(value)}
          />
        </IconTooltip>
      </div>
    </div>
  );
}
