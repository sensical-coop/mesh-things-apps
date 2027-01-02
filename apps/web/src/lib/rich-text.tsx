import type { ReactElement, ReactNode } from "react";

/** Renders a message's `<strong>` tag, which marks the name of a setting in another app. */
export function strong(chunks: ReactNode): ReactElement {
  return <strong className="text-body-medium text-text-primary">{chunks}</strong>;
}
