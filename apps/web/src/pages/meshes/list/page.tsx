import type { Mesh } from "@mtt/contracts";
import { matchesListQuery } from "@mtt/contracts/list-filter";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiDeleteBinLine,
  RiHashtag,
  RiLock2Line,
  RiLoginBoxLine,
  RiNodeTree,
  RiPulseLine,
  RiRouterLine,
  RiSettings3Line,
  RiUserLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { DataTable } from "@/components/data-table";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RowLink } from "@/components/row-link";
import { RowMenu } from "@/components/row-menu";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { canUseArchive, meshArchiveState } from "@/features/archive/model";
import type { MeshArchiveState } from "@/features/archive/model";
import { ArchiveMenuItem } from "@/features/archive/ui/archive-menu-item";
import { MeshArchiveDialog } from "@/features/archive/ui/mesh-archive-dialog";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import {
  MESH_STATUSES,
  MESH_STATUS_KINDS,
  MESH_STATUS_RANK,
  canEditMesh,
  meshSourceItems,
  meshSourceText,
  meshStatus,
  meshTitle,
  sourceSelectValue,
} from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { CreateMeshFlow } from "@/features/mesh/ui/create-mesh-flow";
import { DeleteMeshDialog } from "@/features/mesh/ui/delete-mesh-dialog";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { MeshSourceLabel } from "@/features/mesh/ui/mesh-source-label";
import { MeshStatusLabel } from "@/features/mesh/ui/mesh-status-label";
import { useSourcesQuery } from "@/features/source/queries";
import { useMeshTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<Mesh>();

export function MeshesPage(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  // Every visible mesh loads at once and the filters run on the rows, so they can cover
  // what the table derives (status) as well as what the API returns.
  const meshes = useMeshesQuery();
  const { me, isSuperuser, isOperator, ownerLabel } = useOwnerDirectory();
  const sources = useSourcesQuery(isOperator);
  const enforced = useTermsEnforced();
  const meshTerms = useMeshTermsQuery(enforced === true);
  const [meshToDelete, setMeshToDelete] = useState<Mesh | null>(null);
  const [meshToEdit, setMeshToEdit] = useState<Mesh | null>(null);
  const [meshToArchive, setMeshToArchive] = useState<{ mesh: Mesh; state: MeshArchiveState } | null>(null);
  const rows = useMemo(() => meshes.data ?? [], [meshes.data]);
  // Public meshes can belong to someone else, so say whose.
  const showOwner = isSuperuser || rows.some((row) => row.owner_id !== me?.id);
  // Only operators have sources; for everyone else every mesh is on the default broker.
  const showSource = isOperator || rows.some((row) => row.source_id != null);
  const sourceStatusById = useMemo(
    () => new Map((sources.data ?? []).map((source) => [source.id, source.status])),
    [sources.data],
  );
  const statusOf = useCallback(
    (row: Mesh) =>
      meshStatus(row, {
        // Display only: terms count once confirmed, so a lite instance never flashes terms states.
        termsEnforced: enforced === true,
        currentTermsVersion: meshTerms.data?.version,
        sourceStatus: row.source_id ? sourceStatusById.get(row.source_id) : undefined,
        now: new Date(),
      }),
    [enforced, meshTerms.data?.version, sourceStatusById],
  );
  const sourceRows = useMemo(() => sources.data ?? [], [sources.data]);

  const ownerIds = useMemo(() => [...new Set(rows.map((row) => row.owner_id))], [rows]);
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      {
        key: "label",
        urlKey: "label",
        label: formatMessage({ id: "page.meshes.list.filters.label", defaultMessage: "Label" }),
        type: "text",
      },
      {
        key: "channel_id",
        urlKey: "channel_id",
        label: formatMessage({ id: "page.meshes.list.filters.channelId", defaultMessage: "Channel ID" }),
        type: "text",
      },
      ...(showSource
        ? [
            {
              key: "source",
              urlKey: "source",
              label: formatMessage({ id: "page.meshes.list.filters.source", defaultMessage: "Source" }),
              type: "select" as const,
              options: meshSourceItems(sourceRows, formatMessage),
            },
          ]
        : []),
      {
        key: "status",
        urlKey: "status",
        label: formatMessage({ id: "page.meshes.list.filters.status", defaultMessage: "Status" }),
        type: "select",
        options: MESH_STATUS_KINDS.map((kind) => ({
          value: kind,
          label: formatMessage(MESH_STATUSES[kind].label),
        })),
      },
      {
        key: "access",
        urlKey: "access",
        label: formatMessage({ id: "page.meshes.list.filters.access", defaultMessage: "Access" }),
        type: "select",
        options: [
          {
            value: "public",
            label: formatMessage({ id: "common.access.public", defaultMessage: "Public" }),
          },
          {
            value: "private",
            label: formatMessage({ id: "common.access.private", defaultMessage: "Private" }),
          },
        ],
      },
      {
        key: "devices",
        urlKey: "devices",
        label: formatMessage({ id: "page.meshes.list.filters.devices", defaultMessage: "Devices" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.meshes.list.filters.devicesTrue", defaultMessage: "With devices" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.meshes.list.filters.devicesFalse", defaultMessage: "Without devices" }),
          },
        ],
      },
      ...(showOwner
        ? [
            {
              key: "owner",
              urlKey: "owner",
              label: formatMessage({ id: "page.meshes.list.filters.owner", defaultMessage: "Owner" }),
              type: "select" as const,
              options: ownerIds.map((ownerId) => ({
                value: ownerId,
                label: ownerLabel(ownerId),
              })),
            },
          ]
        : []),
    ],
    [formatMessage, showSource, showOwner, sourceRows, ownerIds, ownerLabel],
  );
  const filters = useSmartFilters({ specs });
  const shownRows = rows.filter((row) =>
    matchesListQuery((field) => {
      switch (field) {
        case "label":
          return meshTitle(row);
        case "channel_id":
          return row.channel_id;
        case "source":
          return sourceSelectValue(row.source_id);
        case "status":
          return statusOf(row).kind;
        case "access":
          return row.is_public ? "public" : "private";
        case "devices":
          return String(row.device_count > 0);
        case "owner":
          return row.owner_id;
        default:
          return undefined;
      }
    }, filters.queryString),
  );

  const columns = useMemo(
    () => [
      col.accessor((row) => meshTitle(row), {
        id: "label",
        header: formatMessage({ id: "page.meshes.list.columns.mesh", defaultMessage: "Mesh" }),
        size: 240,
        meta: { icon: RiNodeTree },
        cell: (info) => (
          <RowLink to={routes.mesh} params={{ meshId: info.row.original.id }}>
            {info.getValue()}
          </RowLink>
        ),
      }),
      col.accessor((row) => Boolean(row.is_public), {
        id: "access",
        header: formatMessage({ id: "page.meshes.list.columns.access", defaultMessage: "Access" }),
        size: 130,
        meta: { icon: RiLock2Line },
        cell: (info) => <AccessLabel isPublic={info.getValue()} />,
      }),
      col.accessor("channel_id", {
        header: formatMessage({ id: "page.meshes.list.columns.channel", defaultMessage: "Channel" }),
        meta: { icon: RiHashtag },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      ...(showSource
        ? [
            col.accessor((row) => meshSourceText(row, sourceRows, formatMessage), {
              id: "source",
              header: formatMessage({ id: "page.meshes.list.columns.source", defaultMessage: "Source" }),
              meta: { icon: RiLoginBoxLine },
              cell: (info) => <MeshSourceLabel mesh={info.row.original} sources={sourceRows} />,
            }),
          ]
        : []),
      col.accessor((row) => MESH_STATUS_RANK[statusOf(row).kind], {
        id: "status",
        // Ranked most urgent first, so the first click lists what needs attention on top.
        header: formatMessage({ id: "page.meshes.list.columns.status", defaultMessage: "Status" }),
        size: 220,
        meta: { icon: RiPulseLine },
        cell: (info) => <MeshStatusLabel status={statusOf(info.row.original)} />,
      }),
      col.accessor("device_count", {
        id: "devices",
        header: formatMessage({ id: "page.meshes.list.columns.devices", defaultMessage: "Devices" }),
        size: 140,
        meta: { icon: RiRouterLine, align: "end" },
        cell: (info) => <span className="text-text-secondary tabular-nums">{formatNumber(info.getValue())}</span>,
      }),
      ...(showOwner
        ? [
            col.accessor((row) => ownerLabel(row.owner_id), {
              id: "owner",
              header: formatMessage({ id: "page.meshes.list.columns.owner", defaultMessage: "Owner" }),
              meta: { icon: RiUserLine },
              cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
            }),
          ]
        : []),
      col.display({
        id: "open",
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.meshes.list.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        size: 80,
        meta: { align: "end", pinned: true },
        enableSorting: false,
        cell: ({ row }) => {
          const canEdit = canEditMesh(row.original, me);
          // Only where the API sent the archive count, which it does for the owner and superusers.
          const archive = canUseArchive(me, row.original.owner_id) ? meshArchiveState(row.original) : null;
          const archivable = archive !== null && archive.devices > 0;
          if (!canEdit && !archivable) {
            return null;
          }
          return (
            <RowMenu name={meshTitle(row.original)}>
              {canEdit ? (
                <DropdownMenuItem onClick={() => setMeshToEdit(row.original)}>
                  <RiSettings3Line aria-hidden />
                  {formatMessage({ id: "page.meshes.list.edit", defaultMessage: "Edit mesh" })}
                </DropdownMenuItem>
              ) : null}
              {archivable ? (
                <ArchiveMenuItem
                  state={archive}
                  onClick={() => setMeshToArchive({ mesh: row.original, state: archive })}
                />
              ) : null}
              {canEdit ? (
                <DropdownMenuItem variant="destructive" onClick={() => setMeshToDelete(row.original)}>
                  <RiDeleteBinLine aria-hidden />
                  {formatMessage({ id: "page.meshes.list.delete", defaultMessage: "Delete mesh" })}
                </DropdownMenuItem>
              ) : null}
            </RowMenu>
          );
        },
      }),
    ],
    [formatMessage, formatNumber, me, ownerLabel, showOwner, showSource, sourceRows, statusOf],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.meshes.list.title", defaultMessage: "Meshes" })}
        action={<CreateMeshFlow />}
        toolbar={<SmartFilterToolbar filters={filters} />}
      >
        <LoadError query={meshes} className="px-5 py-4">
          {formatMessage({ id: "page.meshes.list.panel.error", defaultMessage: "Meshes didn't load." })}
        </LoadError>
        {meshes.error && !meshes.data ? null : (
          <DataTable
            id="meshes"
            data={meshes.data && shownRows}
            columns={columns}
            getRowId={(row) => row.id}
            empty={
              filters.active
                ? formatMessage({
                    id: "page.meshes.list.empty.filtered",
                    defaultMessage: "No meshes match these filters.",
                  })
                : formatMessage({
                    id: "page.meshes.list.empty.default",
                    defaultMessage: "No meshes yet. Create a mesh so gateways have a channel and key to join.",
                  })
            }
          />
        )}
      </ListFrame>
      {meshToEdit ? (
        <EditMeshDialog key={meshToEdit.id} mesh={meshToEdit} open onClose={() => setMeshToEdit(null)} />
      ) : null}
      {meshToArchive ? <MeshArchiveDialog {...meshToArchive} onClose={() => setMeshToArchive(null)} /> : null}
      {/* Keyed so it unmounts on close: without its row, the text would change while it fades out. */}
      <DeleteMeshDialog key={meshToDelete?.id ?? "none"} mesh={meshToDelete} onClose={() => setMeshToDelete(null)} />
    </>
  );
}
