import type { Export } from "@mtt/contracts";
import { EXPORT_HISTORY_DAYS, daysInRange, isActive } from "@mtt/domain/export/Export";
import { ExportFormat } from "@mtt/domain/export/status";
import { useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonFields } from "@/components/skeleton-fields";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { deviceTitle } from "@/features/device/model";
import { requestOf } from "@/features/export/model";
import { useExportsQuery } from "@/features/export/queries";
import { CsvRequestForm } from "@/features/export/ui/csv-request-form";
import type { CsvRequestDraft } from "@/features/export/ui/csv-request-form";
import { ExportsTable } from "@/features/export/ui/exports-table";
import { useRequestExport } from "@/features/export/use-request-export";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useDevicesOfMeshes, useMeshesQuery } from "@/features/mesh/queries";
import { pageHeadingClass } from "@/lib/page-heading";
import { lastDays, shiftDay, utcToday } from "@/lib/time";

/** The days just before a past download, of the same length, as a starting point for another interval. */
function previousInterval(row: Export): CsvRequestDraft["range"] {
  const length = daysInRange(row.start, row.stop);
  const stop = shiftDay(row.start, -1);
  return { start: shiftDay(stop, -(length - 1)), stop: stop > utcToday() ? utcToday() : stop };
}

/** Every user's CSV downloads: request one for a mesh they own, follow it, and ask again later. */
export function CsvDownloadsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const meshes = useMeshesQuery();
  const exports = useExportsQuery();
  const own = useMemo(() => (meshes.data ?? []).filter((mesh) => canEditMesh(mesh, me)), [meshes.data, me]);
  const meshTitles = useMemo(
    () => new Map((meshes.data ?? []).map((mesh) => [mesh.id, meshTitle(mesh)])),
    [meshes.data],
  );
  const rows = (exports.data ?? []).filter((row) => row.format === ExportFormat.Csv);
  // Only downloads of chosen devices name them, so only their meshes' devices are loaded.
  const namedMeshIds = new Set(
    rows.filter((row) => row.node_ids && meshTitles.has(row.mesh_id)).map((row) => row.mesh_id),
  );
  const deviceTitles = new Map(
    useDevicesOfMeshes([...namedMeshIds]).map((device) => [`${device.mesh_id}:${device.node_id}`, deviceTitle(device)]),
  );
  const requested = useRequestExport();
  const requestedAgain = useRequestExport();
  const formRef = useRef<HTMLDivElement>(null);
  // Bumped to restart the form from a past download's mesh and devices.
  const [draft, setDraft] = useState<{ key: number; value: CsvRequestDraft } | null>(null);
  const initial: CsvRequestDraft = draft?.value ?? { meshId: own[0]?.id ?? "", nodeIds: null, range: lastDays(7) };

  function anotherInterval(row: Export) {
    requested.reset();
    requestedAgain.reset();
    setDraft({
      key: (draft?.key ?? 0) + 1,
      value: { meshId: row.mesh_id, nodeIds: row.node_ids ?? null, range: previousInterval(row) },
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => document.getElementById("csv-start")?.focus(), 300);
  }

  return (
    <>
      <div className={pageHeadingClass}>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="min-w-0 text-title-2-semibold text-text-primary">
            {formatMessage({ id: "page.csvDownloads.title", defaultMessage: "CSV downloads" })}
          </h1>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <div ref={formRef} className="scroll-mt-20">
          <PanelFrame
            title={<h2>{formatMessage({ id: "page.csvDownloads.new.title", defaultMessage: "New download" })}</h2>}
          >
            {meshes.isPending ? <SkeletonFields /> : null}
            <LoadError query={meshes}>
              {formatMessage({ id: "page.csvDownloads.meshesError", defaultMessage: "Meshes didn't load." })}
            </LoadError>
            {meshes.data && own.length === 0 ? (
              <StatusCopy>
                {formatMessage({
                  id: "page.csvDownloads.noMeshes",
                  defaultMessage: "You can download the readings of meshes you own. You don't own any yet.",
                })}
              </StatusCopy>
            ) : null}
            {own.length ? (
              <CsvRequestForm
                key={draft?.key ?? 0}
                meshes={own}
                initial={initial}
                requested={requested}
                active={exports.data?.find((row) => isActive(row.status))}
                // Newest first, so this is the last one asked for, with the form or with "Request again".
                own={exports.data?.find(
                  (row) => row.id === requested.created?.id || row.id === requestedAgain.created?.id,
                )}
              />
            ) : null}
          </PanelFrame>
        </div>
        <PanelFrame
          title={
            <h2>{formatMessage({ id: "feature.export.history.title", defaultMessage: "History of downloads" })}</h2>
          }
          description={formatMessage(
            {
              id: "page.csvDownloads.history.description",
              defaultMessage: "What you requested in the last {days} days. Expired files can be requested again.",
            },
            { days: EXPORT_HISTORY_DAYS },
          )}
        >
          <div className="flex flex-col gap-4">
            {exports.isPending ? <SkeletonRows rows={3} /> : null}
            <LoadError query={exports}>
              {formatMessage({ id: "page.csvDownloads.list.error", defaultMessage: "Your downloads didn't load." })}
            </LoadError>
            {exports.data && rows.length === 0 ? (
              <StatusCopy>
                {formatMessage({ id: "feature.export.history.empty", defaultMessage: "No downloads yet." })}
              </StatusCopy>
            ) : null}
            {requestedAgain.error ? <StatusCopy>{requestedAgain.error}</StatusCopy> : null}
            {rows.length ? (
              <ExportsTable
                rows={rows}
                meshTitles={meshTitles}
                deviceTitles={deviceTitles}
                requesting={requestedAgain.pending}
                onRequestAgain={(row) => {
                  requested.reset();
                  requestedAgain.request(row.mesh_id, requestOf(row));
                }}
                onAnotherInterval={anotherInterval}
              />
            ) : null}
          </div>
        </PanelFrame>
      </div>
    </>
  );
}
