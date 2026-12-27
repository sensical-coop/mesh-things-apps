import { matchesListQuery } from "@mtt/contracts/list-filter";
import { parseAsString, useQueryState } from "nuqs";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { deviceFilterField, useDeviceFilterSpecs } from "@/features/device/use-device-filter-specs";
import { useVariantCatalog } from "@/features/device/use-variant-catalog";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery, useMeshesQuery } from "@/features/mesh/queries";
import { MeshPicker } from "@/features/mesh/ui/mesh-picker";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { MeshAlarmsList } from "./mesh-alarms-list";

// One mesh at a time, its devices collapsed until opened: listing every device's channels
// up front cost two requests per device and ran a large mesh into the API's rate limit.
export function AlarmsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const [selected, setSelected] = useQueryState("mesh", parseAsString);
  const meshes = useMeshesQuery();
  // Alarms are configuration, so public meshes someone else owns don't belong here.
  const editableMeshes = useMemo(
    () =>
      (meshes.data ?? [])
        .filter((mesh) => canEditMesh(mesh, me))
        .sort((a, b) => meshTitle(a).localeCompare(meshTitle(b))),
    [meshes.data, me],
  );
  const current = editableMeshes.find((mesh) => mesh.id === selected) ?? editableMeshes[0];
  const devices = useMeshDevicesQuery(current?.id);
  // One catalog request names every variant, instead of one per device.
  const { catalog: variants } = useVariantCatalog();
  const deviceSpecs = useDeviceFilterSpecs();
  const specs = useMemo<Array<FilterSpec>>(
    () => [deviceSpecs.label, deviceSpecs.is_gateway, ...deviceSpecs.telemetry_variant],
    [deviceSpecs],
  );
  const filters = useSmartFilters({ specs });
  const shownDevices = (devices.data ?? []).filter((device) =>
    matchesListQuery((field) => deviceFilterField(device, field), filters.queryString),
  );

  const meshesLoading = meshes.isPending || !me;

  return (
    <>
      <PanelFrame
        title={
          <h1 className="text-title-3-semibold text-text-primary">
            {formatMessage({ id: "page.alarms.list.title", defaultMessage: "Alarms" })}
          </h1>
        }
        description={formatMessage({
          id: "page.alarms.list.panel.descriptionByMesh",
          defaultMessage: "Select a mesh to configure the alarms on each channel.",
        })}
      >
        <div className="flex flex-col gap-6">
          {meshesLoading ? <SkeletonRows rows={3} /> : null}
          <LoadError query={meshes}>
            {formatMessage({ id: "page.alarms.list.meshesError", defaultMessage: "Meshes didn't load." })}
          </LoadError>
          {!meshesLoading && meshes.data && !current ? (
            <StatusCopy>
              {formatMessage({
                id: "page.alarms.list.noMeshes",
                defaultMessage: "No meshes of yours yet. Alarms are set on the devices of a mesh you own.",
              })}
            </StatusCopy>
          ) : null}
          {current ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <MeshPicker
                  meshes={editableMeshes}
                  value={current.id}
                  onChange={(meshId) => void setSelected(meshId)}
                />
                <SmartFilterToolbar filters={filters} />
              </div>
              {devices.isPending ? <SkeletonRows rows={3} /> : null}
              <LoadError query={devices}>
                {formatMessage({ id: "page.alarms.list.devicesError", defaultMessage: "Devices didn't load." })}
              </LoadError>
              {devices.data && !shownDevices.length ? (
                <StatusCopy>
                  {filters.active
                    ? formatMessage({
                        id: "page.alarms.list.emptyFiltered",
                        defaultMessage: "No devices match these filters.",
                      })
                    : formatMessage({
                        id: "page.alarms.list.emptyMesh",
                        defaultMessage: "No devices registered on this mesh yet.",
                      })}
                </StatusCopy>
              ) : null}
              {devices.data && shownDevices.length ? (
                <MeshAlarmsList
                  key={`${current.id}?${filters.queryString}`}
                  devices={shownDevices}
                  variants={variants ?? []}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </PanelFrame>
    </>
  );
}
