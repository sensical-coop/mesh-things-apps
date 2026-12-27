import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { byRadioState, isDeviceLive } from "@/features/device/model";
import type { RadioFilter } from "@/features/device/model";
import { DeviceRadioFilter } from "@/features/device/ui/radio-filter";
import { FleetMap } from "@/features/mesh/ui/fleet-map";
import type { FleetPoint } from "@/features/mesh/ui/fleet-map";

export function MeshFleetMap({ points, now }: { points: Array<FleetPoint>; now: number }): ReactElement {
  const { formatMessage } = useIntl();
  const [radio, setRadio] = useState<RadioFilter>("all");
  const byRadio = useMemo(
    () => byRadioState(points.map((point) => ({ ...point, live: isDeviceLive(point.device, now) }))),
    [points, now],
  );
  const counts: Record<RadioFilter, number> = {
    all: byRadio.all.length,
    live: byRadio.live.length,
    silent: byRadio.silent.length,
  };
  // A state left with no devices falls back to all, so the map (and this filter on it) never vanishes.
  const shown = counts[radio] ? radio : "all";
  const filter = <DeviceRadioFilter floating counts={counts} value={shown} onChange={setRadio} />;
  return (
    <FleetMap
      fitKey={shown}
      now={now}
      points={byRadio[shown]}
      controls={
        <div className="flex items-center gap-2">
          {filter}
          <FullScreenDialog
            iconOnly
            title={formatMessage({ id: "page.meshes.detail.fleet.title", defaultMessage: "Fleet" })}
          >
            <FleetMap fitKey={shown} now={now} points={byRadio[shown]} controls={filter} className="size-full" />
          </FullScreenDialog>
        </div>
      }
      className="h-112 grow"
    />
  );
}
