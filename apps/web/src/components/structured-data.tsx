import type { ReactElement } from "react";

/** A schema.org object, for search engines and assistants. */
export function StructuredData({ data }: { data: Record<string, unknown> }): ReactElement {
  // `<` is escaped so that no text in the data can close the script.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll("<", String.raw`\u003c`);
  return <script type="application/ld+json">{json}</script>;
}
