import type { DataDeletion } from "@mtt/contracts";
import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { DataTable } from "@mtt/ui/components/data-table";
import {
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiDatabase2Line,
  RiErrorWarningLine,
  RiInformationLine,
  RiLoginBoxLine,
  RiNodeTree,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { SegmentedFilter } from "@/components/segmented-filter";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { DATA_DELETION_STATUSES, isDeletionOverdue } from "@/features/data-deletion/model";
import type { DataDeletionStatusFilter } from "@/features/data-deletion/model";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { DataDeletionStatusLabel } from "@/features/data-deletion/ui/data-deletion-status-label";
import { meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { sourceTitle } from "@/features/source/model";
import { useSourcesQuery } from "@/features/source/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<DataDeletion>();

/** Failures only matter while the deletion is still to be done. */
const failedAttempts = (row: DataDeletion) => (row.status === DataDeletionStatus.Pending ? row.attempts : 0);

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
      plan_retention: formatMessage({
        id: "page.dataDeletions.reason.planRetention",
        defaultMessage: "Older than the plan keeps",
      }),
    }),
    [formatMessage],
  );

  // Columns most rows would leave empty are there only when one fills them.
  const shown = useMemo(() => {
    const rows = deletions.data ?? [];
    return {
      source: rows.some((row) => row.source_id),
      finished: rows.some((row) => row.completed_at),
      failures: rows.some((row) => failedAttempts(row) > 0),
    };
  }, [deletions.data]);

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
                className="rounded-full text-text-primary outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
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
        cell: (info) => <span className="text-text-primary">{reasonLabels[info.getValue()]}</span>,
      }),
      ...(shown.source
        ? [
            col.accessor(
              ({ source_id: sourceId }) => {
                const source = sourceId ? sourceById.get(sourceId) : undefined;
                if (source) {
                  return sourceTitle(source);
                }
                return sourceId
                  ? formatMessage({ id: "page.dataDeletions.deletedSource", defaultMessage: "Deleted source" })
                  : "";
              },
              {
                id: "source",
                header: formatMessage({ id: "page.dataDeletions.columns.source", defaultMessage: "Source" }),
                meta: { icon: RiLoginBoxLine },
                cell: (info) =>
                  info.getValue() ? <span className="text-text-secondary">{info.getValue()}</span> : null,
              },
            ),
          ]
        : []),
      col.accessor("requested_at", {
        header: formatMessage({ id: "page.dataDeletions.columns.requested", defaultMessage: "Requested" }),
        size: 180,
        meta: { icon: RiTimeLine },
        cell: (info) => <span className="text-text-secondary">{formatWhen(info.getValue())}</span>,
      }),
      col.accessor(
        (row) =>
          row.requested_by_id
            ? ownerName(row.requested_by_id)
            : formatMessage({ id: "page.dataDeletions.bySystem", defaultMessage: "Automatic" }),
        {
          id: "requested_by",
          header: formatMessage({ id: "page.dataDeletions.columns.requestedBy", defaultMessage: "Requested by" }),
          size: 160,
          meta: { icon: RiUserLine },
          cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
        },
      ),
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
        cell: (info) => (
          <DataDeletionStatusLabel
            status={info.getValue()}
            overdue={isDeletionOverdue(info.row.original, Date.now())}
          />
        ),
      }),
      ...(shown.finished
        ? [
            col.accessor("completed_at", {
              header: formatMessage({ id: "page.dataDeletions.columns.finished", defaultMessage: "Finished" }),
              size: 180,
              meta: { icon: RiTimeLine },
              cell: (info) =>
                info.getValue() ? <span className="text-text-secondary">{formatWhen(info.getValue())}</span> : null,
            }),
          ]
        : []),
      ...(shown.failures
        ? [
            col.accessor(failedAttempts, {
              id: "failures",
              header: formatMessage({ id: "page.dataDeletions.columns.failures", defaultMessage: "Failures" }),
              size: 240,
              meta: { icon: RiErrorWarningLine },
              cell: ({ row: { original }, getValue }) =>
                getValue() ? (
                  <span className="text-text-secondary">
                    {formatMessage(
                      {
                        id: "page.dataDeletions.attempts",
                        defaultMessage: "{count, plural, one {# failed attempt} other {# failed attempts}}",
                      },
                      { count: getValue() },
                    )}
                    {original.last_error ? `: ${original.last_error}` : ""}
                  </span>
                ) : null,
            }),
          ]
        : []),
    ],
    [formatMessage, formatWhen, meshById, sourceById, ownerName, reasonLabels, shown],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.dataDeletions.title", defaultMessage: "Scheduled deletions" })}
        description={formatMessage({
          id: "page.dataDeletions.panel.description",
          defaultMessage:
            "A mesh's readings are scheduled for deletion when the mesh is deleted, moved off its source, or its terms lapse. They stay readable until the date shown, then are deleted from the time-series store and the archive. Renewing, or moving a mesh back, cancels the scheduled deletion.",
        })}
        toolbar={
          <SegmentedFilter
            label={formatMessage({ id: "page.dataDeletions.filter.label", defaultMessage: "Status" })}
            options={DATA_DELETION_STATUSES}
            optionLabels={statusLabels}
            value={status}
            onChange={setStatus}
          />
        }
      >
        <LoadError query={deletions} className="px-5 py-4">
          {formatMessage({ id: "page.dataDeletions.panel.error", defaultMessage: "Deletions didn't load." })}
        </LoadError>
        {deletions.error && !deletions.data ? null : (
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
