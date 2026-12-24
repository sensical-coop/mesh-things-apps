import type { DataDeletion } from "@mtt/contracts";
import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { DataTable } from "@mtt/ui/components/data-table";
import {
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiDatabase2Line,
  RiInformationLine,
  RiNodeTree,
  RiUserLine,
} from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { SegmentedFilter } from "@/components/segmented-filter";
import { SkeletonRows } from "@/components/skeleton-rows";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { DATA_DELETION_STATUSES, isDeletionOverdue } from "@/features/data-deletion/model";
import type { DataDeletionStatusFilter } from "@/features/data-deletion/model";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { DataDeletionStatusChip } from "@/features/data-deletion/ui/data-deletion-status-chip";
import { meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { sourceTitle } from "@/features/source/model";
import { useSourcesQuery } from "@/features/source/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<DataDeletion>();

/** Superusers: whose stored readings are due for deletion, why, and whether it worked. */
export function DataDeletionsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const tableLabels = useDataTableLabels();
  const { ownerName } = useOwnerDirectory();
  const [status, setStatus] = useState<DataDeletionStatusFilter>(DataDeletionStatus.Pending);
  const deletions = useDataDeletionsQuery({ status });
  // Names for meshes and sources that still exist; a deleted mesh shows its id.
  const meshes = useMeshesQuery();
  const sources = useSourcesQuery();
  const meshById = useMemo(() => new Map((meshes.data ?? []).map((mesh) => [mesh.id, mesh])), [meshes.data]);
  const sourceById = useMemo(() => new Map((sources.data ?? []).map((source) => [source.id, source])), [sources.data]);

  const statusLabels: Record<DataDeletionStatusFilter, string> = {
    [DataDeletionStatus.Pending]: formatMessage({
      id: "page.dataDeletions.filter.pending",
      defaultMessage: "Scheduled",
    }),
    [DataDeletionStatus.Done]: formatMessage({ id: "page.dataDeletions.filter.done", defaultMessage: "Deleted" }),
    [DataDeletionStatus.Cancelled]: formatMessage({
      id: "page.dataDeletions.filter.cancelled",
      defaultMessage: "Cancelled",
    }),
    all: formatMessage({ id: "page.dataDeletions.filter.all", defaultMessage: "All" }),
  };
  const reasonLabels = useMemo<Record<DataDeletion["reason"], string>>(
    () => ({
      mesh_deleted: formatMessage({ id: "page.dataDeletions.reason.meshDeleted", defaultMessage: "Mesh deleted" }),
      source_detached: formatMessage({
        id: "page.dataDeletions.reason.sourceDetached",
        defaultMessage: "Moved off its source",
      }),
      terms_lapsed: formatMessage({ id: "page.dataDeletions.reason.termsLapsed", defaultMessage: "Terms lapsed" }),
    }),
    [formatMessage],
  );

  const columns = useMemo(
    () => [
      col.accessor(
        (row) => {
          const mesh = meshById.get(row.mesh_id);
          return mesh ? meshTitle(mesh) : "";
        },
        {
          id: "mesh_id",
          header: formatMessage({ id: "page.dataDeletions.columns.mesh", defaultMessage: "Mesh" }),
          size: 180,
          meta: { icon: RiNodeTree },
          cell: (info) => {
            const { mesh_id: meshId } = info.row.original;
            const mesh = meshById.get(meshId);
            return mesh ? (
              <Link
                to={routes.mesh}
                params={{ meshId: mesh.id }}
                className="rounded-full text-text-primary outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                {info.getValue()}
              </Link>
            ) : (
              <span className="flex flex-col">
                <span className="text-text-secondary">
                  {formatMessage({ id: "page.dataDeletions.deletedMesh", defaultMessage: "Deleted mesh" })}
                </span>
                <span className="font-mono text-caption-1-regular text-text-tertiary">{meshId.slice(0, 8)}</span>
              </span>
            );
          },
        },
      ),
      col.accessor("reason", {
        header: formatMessage({ id: "page.dataDeletions.columns.reason", defaultMessage: "Why" }),
        size: 180,
        meta: { icon: RiInformationLine },
        cell: (info) => {
          const source = info.row.original.source_id ? sourceById.get(info.row.original.source_id) : undefined;
          return (
            <span className="flex flex-col">
              <span className="truncate text-text-primary">{reasonLabels[info.getValue()]}</span>
              {info.row.original.source_id ? (
                <span className="truncate text-caption-1-regular text-text-tertiary">
                  {source
                    ? sourceTitle(source)
                    : formatMessage({ id: "page.dataDeletions.deletedSource", defaultMessage: "Deleted source" })}
                </span>
              ) : null}
            </span>
          );
        },
      }),
      col.accessor("requested_at", {
        header: formatMessage({ id: "page.dataDeletions.columns.requested", defaultMessage: "Requested" }),
        meta: { icon: RiUserLine },
        cell: (info) => (
          <span className="flex flex-col">
            <span className="text-text-secondary">{formatWhen(info.getValue())}</span>
            <span className="truncate text-caption-1-regular text-text-tertiary">
              {info.row.original.requested_by_id
                ? ownerName(info.row.original.requested_by_id)
                : formatMessage({ id: "page.dataDeletions.bySystem", defaultMessage: "Automatic" })}
            </span>
          </span>
        ),
      }),
      col.accessor("delete_after", {
        header: formatMessage({ id: "page.dataDeletions.columns.deleteAfter", defaultMessage: "Deletion date" }),
        size: 180,
        meta: { icon: RiCalendarLine },
        cell: (info) => <span className="text-text-secondary">{formatWhen(info.getValue())}</span>,
      }),
      col.accessor("data_until", {
        header: formatMessage({ id: "page.dataDeletions.columns.dataUntil", defaultMessage: "Readings" }),
        meta: { icon: RiDatabase2Line },
        cell: (info) => (
          <span className="text-text-secondary">
            {info.getValue()
              ? formatMessage(
                  { id: "page.dataDeletions.dataUntil", defaultMessage: "Up to {when}" },
                  { when: formatWhen(info.getValue()) },
                )
              : formatMessage({ id: "page.dataDeletions.allData", defaultMessage: "All" })}
          </span>
        ),
      }),
      col.accessor("status", {
        header: formatMessage({ id: "page.dataDeletions.columns.status", defaultMessage: "Status" }),
        meta: { icon: RiCheckboxCircleLine },
        cell: (info) => {
          const row = info.row.original;
          return (
            <span className="flex flex-col items-start gap-1 @max-xl/table:items-end">
              <DataDeletionStatusChip status={row.status} overdue={isDeletionOverdue(row, Date.now())} />
              {row.completed_at ? (
                <span className="truncate text-caption-1-regular text-text-tertiary">
                  {formatWhen(row.completed_at)}
                </span>
              ) : null}
              {row.attempts > 0 && row.status === DataDeletionStatus.Pending ? (
                <span className="max-w-full truncate text-caption-1-regular text-text-tertiary">
                  {formatMessage(
                    {
                      id: "page.dataDeletions.attempts",
                      defaultMessage: "{count, plural, one {# failed attempt} other {# failed attempts}}",
                    },
                    { count: row.attempts },
                  )}
                  {row.last_error ? `: ${row.last_error}` : ""}
                </span>
              ) : null}
            </span>
          );
        },
      }),
    ],
    [formatMessage, formatWhen, meshById, sourceById, ownerName, reasonLabels],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.dataDeletions.title", defaultMessage: "Scheduled deletions" })}
        description={
          deletions.error
            ? formatMessage({
                id: "page.dataDeletions.panel.error",
                defaultMessage: "Deletions didn't load. Check your connection to the API and try again.",
              })
            : formatMessage({
                id: "page.dataDeletions.panel.description",
                defaultMessage:
                  "A mesh's readings are scheduled for deletion when the mesh is deleted, moved off its source, or its terms lapse. They stay readable until the date shown, then are deleted from the time-series store and the archive. Renewing, or moving a mesh back, cancels the scheduled deletion.",
              })
        }
      >
        <SegmentedFilter
          label={formatMessage({ id: "page.dataDeletions.filter.label", defaultMessage: "Status" })}
          options={DATA_DELETION_STATUSES}
          optionLabels={statusLabels}
          value={status}
          onChange={setStatus}
        />
        {deletions.isPending ? <SkeletonRows /> : null}
        {deletions.error || deletions.isPending ? null : (
          <DataTable
            id="data-deletions"
            {...tableLabels}
            data={deletions.data}
            columns={columns}
            getRowId={(row) => row.id}
            empty={
              status === DataDeletionStatus.Pending
                ? formatMessage({ id: "page.dataDeletions.empty.pending", defaultMessage: "Nothing scheduled." })
                : formatMessage({ id: "page.dataDeletions.empty.other", defaultMessage: "No deletions here." })
            }
          />
        )}
      </ListFrame>
    </>
  );
}
