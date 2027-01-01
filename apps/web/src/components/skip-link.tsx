import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** The first stop of the keyboard: jumps to the page's `<main id="main-content" tabIndex={-1}>`. */
export function SkipLink(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <a
      href="#main-content"
      className="sr-only z-toast rounded-full bg-background-primary-default px-3 py-1.5 text-body-medium text-text-primary focus:not-sr-only focus:fixed focus:inset-s-3 focus:top-3"
    >
      {formatMessage({ id: "console.nav.skipToContent", defaultMessage: "Skip to content" })}
    </a>
  );
}
