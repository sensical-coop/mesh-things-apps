import type { SourceRead } from "@mtt/contracts";
import { SourceStatus } from "@mtt/domain/source/status";

export function sourceTitle(source: Pick<SourceRead, "label" | "server" | "topic">): string {
  return source.label?.trim() || `${source.server} ${source.topic}`;
}

/** What is wrong with a source, from its bridge status; null when it is connected or its status is unknown. */
export function sourceProblem(status: string | undefined): "sourcePaused" | "sourceDisconnected" | null {
  switch (status) {
    case SourceStatus.Paused:
      return "sourcePaused";
    case SourceStatus.Disconnected:
      return "sourceDisconnected";
    default:
      return null;
  }
}
