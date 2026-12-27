import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Spinner } from "@mtt/ui/vendor/shadcn/spinner";
import { RiCheckLine } from "@remixicon/react";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

const SAVED_MS = 2000;

export type SaveButtonProps = {
  /** Names what it saves ("Save account"), so two forms on a page tell their buttons apart. */
  label: string;
  pending: boolean;
  saved: boolean;
  /** Changes on every save (e.g. the mutation's `submittedAt`), so each success shows "Saved" again. */
  savedKey: number;
};

export function SaveButton({ label, pending, saved, savedKey }: SaveButtonProps): ReactElement {
  const { formatMessage } = useIntl();
  const [expiredKey, setExpiredKey] = useState<number | null>(null);
  useEffect(() => {
    if (!saved) {
      return;
    }
    const timer = setTimeout(() => setExpiredKey(savedKey), SAVED_MS);
    return () => clearTimeout(timer);
  }, [saved, savedKey]);
  const showSaved = !pending && saved && expiredKey !== savedKey;

  return (
    <Button
      type="submit"
      size="xs"
      variant={pending || showSaved ? "secondary" : "primary"}
      disabled={pending}
      aria-live="polite"
      leadingIcon={pending ? Spinner : showSaved ? RiCheckLine : undefined}
      className={cx(
        "transition-colors duration-200",
        showSaved && "text-state-success-text hover:text-state-success-text",
      )}
    >
      {pending
        ? formatMessage({ id: "common.saveButton.saving", defaultMessage: "Saving" })
        : showSaved
          ? formatMessage({ id: "common.saveButton.saved", defaultMessage: "Saved" })
          : label}
    </Button>
  );
}
