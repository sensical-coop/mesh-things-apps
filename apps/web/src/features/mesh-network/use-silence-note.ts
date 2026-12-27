import { defineMessages, useIntl } from "react-intl";
import type { SilenceCauses } from "@/features/mesh-network/model";

const NOTES = defineMessages({
  mesh: {
    id: "page.meshes.detail.network.silence.mesh",
    defaultMessage: "nothing from this mesh's gateways",
  },
  unknown: {
    id: "page.meshes.detail.network.silence.unknown",
    defaultMessage: "nothing from any mesh",
  },
});

/** What a chart's tooltip says of a 0 that is a silence, by the time of its bucket. */
export function useSilenceNote(causes: SilenceCauses): (time: string) => string | null {
  const { formatMessage } = useIntl();
  return (time) => {
    const cause = causes.get(Date.parse(time));
    return cause ? formatMessage(NOTES[cause]) : null;
  };
}
