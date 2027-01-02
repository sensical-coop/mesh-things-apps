import type { Mesh } from "@mtt/contracts";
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
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { actionsColumn } from "@/components/actions-column";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { RowLink } from "@/components/row-link";
import { RowMenu } from "@/components/row-menu";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { canUseArchive, meshArchiveState } from "@/features/archive/model";
import type { MeshArchiveState } from "@/features/archive/model";
import { ArchiveMenuItem } from "@/features/archive/ui/archive-menu-item";
import { MeshArchiveDialog } from "@/features/archive/ui/mesh-archive-dialog";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { CONSOLE_PAGES } from "@/features/console/pages";
import {
  MESH_STATUSES,
  MESH_STATUS_KINDS,
  canEditMesh,
  meshSourceItems,
  meshSourceText,
  meshTitle,
  sourceSelectValue,
} from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { CreateMeshFlow } from "@/features/mesh/ui/create-mesh-flow";
import { DeleteMeshDialog } from "@/features/mesh/ui/delete-mesh-dialog";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { MeshSourceLabel } from "@/features/mesh/ui/mesh-source-label";
import { MeshStatusLabel } from "@/features/mesh/ui/mesh-status-label";
import { useMeshStatus } from "@/features/mesh/use-mesh-status";
import { useSourcesQuery } from "@/features/source/queries";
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
  const [meshToDelete, setMeshToDelete] = useState<Mesh | null>(null);
  const [meshToEdit, setMeshToEdit] = useState<Mesh | null>(null);
  const [meshToArchive, setMeshToArchive] = useState<{ mesh: Mesh; state: MeshArchiveState } | null>(null);
  const rows = useMemo(() => meshes.data ?? [], [meshes.data]);
  const showOwner = isSuperuser || rows.some((row) => row.owner_id !== me?.id);
  const showSource = isOperator || rows.some((row) => row.source_id != null);
  const statusOf = useMeshStatus();
  const sourceRows = useMemo(() => sources.data ?? [], [sources.data]);

  const ownerIds = useMemo(() => [...new Set(rows.map((row) => row.owner_id))], [rows]);
  const specs = useMemo<Array<FilterSpec<Mesh>>>(
    () => [
      {
        key: "label",
        label: formatMessage({ id: "page.meshes.list.filters.label", defaultMessage: "Label" }),
        type: "text",
        read: meshTitle,
      },
      {
        key: "channel_id",
        label: formatMessage({ id: "page.meshes.list.filters.channelId", defaultMessage: "Channel ID" }),
        type: "text",
        read: (row) => row.channel_id,
      },
      ...(showSource
        ? [
            {
              key: "source",
              label: formatMessage({ id: "page.meshes.list.filters.source", defaultMessage: "Source" }),
              type: "select" as const,
              read: (row: Mesh) => sourceSelectValue(row.source_id),
              options: meshSourceItems(sourceRows, formatMessage),
            },
          ]
        : []),
      {
        key: "status",
        label: formatMessage({ id: "page.meshes.list.filters.status", defaultMessage: "Status" }),
        type: "select",
        // A mesh whose status the API hides is none of them.
        read: (row) => statusOf(row)?.kind ?? "",
        options: MESH_STATUS_KINDS.map((kind) => ({
          value: kind,
          label: formatMessage(MESH_STATUSES[kind].label),
        })),
      },
      {
        key: "access",
        label: formatMessage({ id: "page.meshes.list.filters.access", defaultMessage: "Access" }),
        type: "select",
        read: (row) => (row.is_public ? "public" : "private"),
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
        label: formatMessage({ id: "page.meshes.list.filters.devices", defaultMessage: "Devices" }),
        type: "select",
        read: (row) => String(row.device_count > 0),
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
              label: formatMessage({ id: "page.meshes.list.filters.owner", defaultMessage: "Owner" }),
              type: "select" as const,
              read: (row: Mesh) => row.owner_id,
              options: ownerIds.map((ownerId) => ({
                value: ownerId,
                label: ownerLabel(ownerId),
              })),
            },
          ]
        : []),
    ],
    [formatMessage, showSource, showOwner, sourceRows, ownerIds, ownerLabel, statusOf],
  );
  const filters = useSmartFilters({ specs });
  const shownRows = rows.filter(filters.matches);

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
      col.accessor(
        (row) => {
          const status = statusOf(row);
          // A mesh whose status the API hides sorts last.
          return status ? MESH_STATUS_KINDS.indexOf(status.kind) : MESH_STATUS_KINDS.length;
        },
        {
          id: "status",
          // Ranked most urgent first, so the first click lists what needs attention on top.
          header: formatMessage({ id: "page.meshes.list.columns.status", defaultMessage: "Status" }),
          size: 220,
          meta: { icon: RiPulseLine },
          cell: (info) => <MeshStatusLabel status={statusOf(info.row.original)} />,
        },
      ),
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
        ...actionsColumn(formatMessage),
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
        title={formatMessage(CONSOLE_PAGES.meshes.title)}
        action={<CreateMeshFlow />}
        toolbar={<SmartFilterToolbar filters={filters} />}
      >
        <DataTable
          id="meshes"
          query={meshes}
          loadError={formatMessage({
            id: "page.meshes.list.panel.error",
            defaultMessage: "We couldn't load your meshes.",
          })}
          data={meshes.data && shownRows}
          columns={columns}
          getRowId={(row) => row.id}
          empty={
            filters.active
              ? formatMessage({
                  id: "page.meshes.list.empty.filtered",
                  defaultMessage: "There are no meshes that match these filters.",
                })
              : formatMessage({
                  id: "page.meshes.list.empty.default",
                  defaultMessage: "No meshes yet. Create one to start receiving data.",
                })
          }
        />
      </ListFrame>
      <DialogPresence>
        {meshToEdit ? <EditMeshDialog mesh={meshToEdit} onClose={() => setMeshToEdit(null)} /> : null}
      </DialogPresence>
      <DialogPresence>
        {meshToArchive ? <MeshArchiveDialog {...meshToArchive} onClose={() => setMeshToArchive(null)} /> : null}
      </DialogPresence>
      <DialogPresence>
        {meshToDelete ? <DeleteMeshDialog mesh={meshToDelete} onClose={() => setMeshToDelete(null)} /> : null}
      </DialogPresence>
    </>
  );
}
