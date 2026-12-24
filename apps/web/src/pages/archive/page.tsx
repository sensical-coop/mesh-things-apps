import { parseAsString, useQueryState } from "nuqs";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { canUseArchive } from "@/features/archive/model";
import { useArchiveManifestQuery } from "@/features/archive/queries";
import { ArchiveConnectFrame } from "@/features/archive/ui/archive-connect-frame";
import { ArchiveExportsFrame } from "@/features/archive/ui/archive-exports-frame";
import { ArchiveFilesFrame } from "@/features/archive/ui/archive-files-frame";
import { ArchiveMeshSummary } from "@/features/archive/ui/archive-mesh-summary";
import { useArchiveCredentials } from "@/features/archive/use-archive-credentials";
import { useMe } from "@/features/auth/use-me";
import { ExportLimits } from "@/features/export/ui/export-limits";
import { useRequestExport } from "@/features/export/use-request-export";
import { meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { MeshPicker } from "@/features/mesh/ui/mesh-picker";
import { readApiError } from "@/lib/api-errors";
import { pageHeadingClass } from "@/lib/page-heading";

export function ArchivePage(): ReactElement {
  const { formatMessage } = useIntl();
  const { me, meId } = useMe();
  const [selected, setSelected] = useQueryState("mesh", parseAsString);
  const meshes = useMeshesQuery();

  // An operator's own meshes; a superuser's too, plus every mesh that already archives something.
  const archivable = (meshes.data ?? []).filter(
    (mesh) => canUseArchive(me, mesh.owner_id) && (mesh.owner_id === meId || (mesh.archived_device_count ?? 0) > 0),
  );

  // The one asked for, else the first that archives something, else the first.
  const current =
    archivable.find((mesh) => mesh.id === selected) ??
    archivable.find((mesh) => (mesh.archived_device_count ?? 0) > 0) ??
    archivable[0];
  // Only the chosen mesh's file list: one request, however many meshes there are.
  const currentManifest = useArchiveManifestQuery(current?.id);
  const noArchive = readApiError(currentManifest.error).status === 404;
  const access = useArchiveCredentials(current?.id);
  const requested = useRequestExport();

  return (
    <>
      <div className={pageHeadingClass}>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="min-w-0 text-title-2-semibold text-text-primary">
            {formatMessage({ id: "page.archive.title", defaultMessage: "Archive" })}
          </h1>
          <p className="max-w-2xl text-body-regular text-text-secondary">
            {formatMessage({
              id: "page.archive.description",
              defaultMessage: "Long-term storage (S3) for devices of your choice.",
            })}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        {meshes.error ? (
          <StatusCopy>
            {formatMessage({
              id: "page.archive.error",
              defaultMessage: "Meshes didn't load. Check your connection to the API and try again.",
            })}
          </StatusCopy>
        ) : null}
        {noArchive ? (
          <StatusCopy>
            {formatMessage({
              id: "page.archive.unavailable",
              defaultMessage:
                "This instance doesn't run the archive. Ask the administrator to enable the full profile with object storage.",
            })}
          </StatusCopy>
        ) : (
          <>
            {meshes.isPending ? <SkeletonRows rows={2} /> : null}
            {meshes.isSuccess && !current ? (
              <StatusCopy>
                {formatMessage({
                  id: "page.archive.noMeshes",
                  defaultMessage: "No meshes yet. Create a mesh and register its devices to archive them.",
                })}
              </StatusCopy>
            ) : null}
            {current ? (
              <>
                <ExportLimits />
                <ArchiveExportsFrame
                  // Remounted once the file list is in, so the range starts from what's stored.
                  key={`exports-${current.id}-${currentManifest.isSuccess}`}
                  meshId={current.id}
                  manifest={currentManifest.data}
                  requested={requested}
                  picker={
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <MeshPicker
                        meshes={archivable}
                        value={current.id}
                        onChange={(meshId) => void setSelected(meshId)}
                      />
                      <ArchiveMeshSummary
                        devices={current.device_count}
                        archived={current.archived_device_count ?? 0}
                      />
                    </div>
                  }
                />
                <ArchiveConnectFrame
                  access={access}
                  prefix={currentManifest.data?.prefix}
                  meshTitle={meshTitle(current)}
                />
                <ArchiveFilesFrame
                  key={current.id}
                  meshId={current.id}
                  manifest={currentManifest.data}
                  pending={currentManifest.isPending}
                  failed={currentManifest.isError}
                  requested={requested}
                />
              </>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
