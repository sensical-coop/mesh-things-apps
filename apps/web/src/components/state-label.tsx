import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement, ReactNode } from "react";

const COLOR = { warning: "orange", error: "rose" } as const;

export type StateLabelProps = {
  /** Only for a state someone has to look at. Leave it out when all is well. */
  tone?: keyof typeof COLOR;
  title?: string;
  children: ReactNode;
};

/** The state of a record as a badge: grey when all is well, so the coloured one is the one that matters. */
export function StateLabel({ tone, title, children }: StateLabelProps): ReactElement {
  return (
    <Chip
      variant="caption"
      color={tone ? COLOR[tone] : "neutral"}
      className="max-w-full min-w-0 shrink-0 rounded-full px-2 align-middle"
      title={title}
    >
      <span className="min-w-0 truncate">{children}</span>
    </Chip>
  );
}
