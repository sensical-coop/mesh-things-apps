import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";

export type PostprocessingChannelProps = {
  name: string;
  /** The wire name under it, in mono: the slot and channel for an input, the channel for an output. */
  detail: string;
  /** An input slot with no channel bound. */
  missing?: boolean;
};

/** One channel a blueprint reads or writes, as a grey tile. */
export function PostprocessingChannel({ name, detail, missing = false }: PostprocessingChannelProps): ReactElement {
  return (
    <li className="flex min-w-0 flex-col rounded-lg bg-background-secondary-default px-3 py-2">
      <span className={cx("text-body-2-medium", missing ? "text-status-yellow-text" : "text-text-primary")}>
        {name}
      </span>
      <span className="font-mono text-caption-1-regular break-all text-text-tertiary">{detail}</span>
    </li>
  );
}
