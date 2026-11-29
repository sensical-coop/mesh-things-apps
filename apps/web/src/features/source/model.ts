import type { SourceRead } from "@mtt/contracts";

export function sourceTitle(source: Pick<SourceRead, "label" | "server" | "topic">): string {
  return source.label?.trim() || `${source.server} ${source.topic}`;
}
