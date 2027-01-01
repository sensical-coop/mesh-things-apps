import type { ReactNode } from "react";

/** Rich text value that sets `<em>` in italics: for the English words a translation keeps. */
export const emphasis = { em: (chunks: ReactNode) => <em lang="en">{chunks}</em> };
