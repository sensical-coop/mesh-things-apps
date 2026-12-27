import { RiCpuLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { StateLabel } from "@/components/state-label";
import { channelIcon } from "@/lib/measurement";

export type AlarmChannelLabelProps = {
  /** Null for an alarm on the whole device. */
  channel: string | null;
  name: string;
};

/** What an alarm watches, with the icon of what it measures. */
export function AlarmChannelLabel({ channel, name }: AlarmChannelLabelProps): ReactElement {
  return (
    <StateLabel icon={channel ? channelIcon(channel) : RiCpuLine} title={name}>
      {name}
    </StateLabel>
  );
}
