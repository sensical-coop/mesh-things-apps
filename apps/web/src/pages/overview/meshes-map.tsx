import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import type { Fleet } from "@/features/attention/model";
import { devicePosition } from "@/features/device/model";
import { FleetMap } from "@/features/mesh/ui/fleet-map";
import { MeshPicker } from "@/features/mesh/ui/mesh-picker";

/** Where the devices are: every mesh on one map, or the one picked. */
export function MeshesMap({ fleets }: { fleets: Array<Fleet> }): ReactElement {
  const { formatMessage } = useIntl();
  const [picked, setPicked] = useState("");
  const placed = fleets
    .map(({ mesh, devices }) => ({
      mesh,
      points: (devices ?? []).flatMap((device) => {
        const position = devicePosition(device);
        return position ? [{ device, lng: position[0], lat: position[1] }] : [];
      }),
    }))
    .filter(({ points }) => points.length);
  const one = placed.find(({ mesh }) => mesh.id === picked);

  return (
    <PanelFrame flush={placed.length > 0}>
      {placed.length ? (
        <FleetMap
          fitKey={one?.mesh.id ?? ""}
          points={one?.points ?? placed.flatMap(({ points }) => points)}
          controls={
            placed.length > 1 ? (
              // The trigger turns see-through on hover, and the map would show.
              <div className="rounded-lg bg-background-primary-default shadow-card">
                <MeshPicker
                  meshes={placed.map(({ mesh }) => mesh)}
                  value={one?.mesh.id ?? ""}
                  onChange={setPicked}
                  allLabel={formatMessage({ id: "page.overview.map.all", defaultMessage: "All meshes" })}
                />
              </div>
            ) : undefined
          }
          className="h-[calc(100dvh-21rem)] min-h-96"
        />
      ) : (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.fleet.noneToPlot",
            defaultMessage: "Register coordinates on a device to plot the mesh.",
          })}
        </StatusCopy>
      )}
    </PanelFrame>
  );
}
