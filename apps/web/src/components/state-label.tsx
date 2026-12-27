import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";

const COLOR = {
  success: "lime",
  warning: "orange",
  error: "rose",
  info: "cyan",
  public: "blue",
  private: "orange",
} as const;

export type StateLabelProps = {
  /**
   * `success`: working as it should. `warning` and `error`: someone has to look. `info`: a kind worth telling
   * apart, like a gateway. `public` and `private`: who can see it. Leave it out when it is none of these: finished, waiting, unknown, or a plain mark.
   */
  tone?: keyof typeof COLOR;
  /** What kind of thing it names, e.g. a channel's. */
  icon?: RemixiconComponentType;
  title?: string;
  children: ReactNode;
};

export function StateLabel({ tone, icon: Icon, title, children }: StateLabelProps): ReactElement {
  return (
    <Chip
      variant="caption"
      color={tone ? COLOR[tone] : "neutral"}
      className="max-w-full min-w-0 shrink-0 rounded-full px-2 align-middle"
      title={title}
    >
      {Icon ? <Icon className="me-1 size-3.5 shrink-0" aria-hidden /> : null}
      <span className="min-w-0 truncate">{children}</span>
    </Chip>
  );
}
