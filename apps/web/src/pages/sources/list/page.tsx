import type { SourceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiAddLine,
  RiDeleteBinLine,
  RiHashtag,
  RiLinkM,
  RiLock2Line,
  RiNodeTree,
  RiPulseLine,
  RiRestartLine,
  RiServerLine,
  RiSettings3Line,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { actionsColumn } from "@/components/actions-column";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { RowMenu } from "@/components/row-menu";
import { StateLabel } from "@/components/state-label";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { sourceTitle } from "@/features/source/model";
import { useSourcesQuery } from "@/features/source/queries";
import { BulkRestartDialog } from "@/features/source/ui/bulk-restart-dialog";
import { DeleteSourceDialog } from "@/features/source/ui/delete-source-dialog";
import { RestartSourceDialog } from "@/features/source/ui/restart-source-dialog";
import { SourceDialog } from "@/features/source/ui/source-dialog";
import { SourceStatusLabel } from "@/features/source/ui/source-status-label";
import { useSourceStatus } from "@/features/source/use-source-status";
import { grantTermsColumns } from "@/features/terms/ui/grant-terms-columns";
import { RenewTermsDialog } from "@/features/terms/ui/renew-terms-dialog";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { useGrantTerms } from "@/features/terms/use-grant-terms";

type SourceRow = SourceRead & { meshes: number };

const col = legacyCreateColumnHelper<SourceRow>();

export function SourcesPage(): ReactElement {
  const { formatDate, formatMessage, formatNumber } = useIntl();
  const { me } = useMe();
  const sources = useSourcesQuery();
  const meshes = useMeshesQuery();
  const [sourceToRenew, setSourceToRenew] = useState<SourceRow | null>(null);
  const [saved, setSaved] = useState<{ source: SourceRead; action: "created" | "updated" | "restarted" } | null>(null);
  const [sourceToEdit, setSourceToEdit] = useState<SourceRow | null>(null);
  const [sourceToDelete, setSourceToDelete] = useState<SourceRow | null>(null);
  const [sourceToRestart, setSourceToRestart] = useState<SourceRow | null>(null);
  const [bulkRestart, setBulkRestart] = useState<{
    sources: Array<SourceRow>;
    setSelected: (ids: Array<string>) => void;
  } | null>(null);

  const rows = useMemo<Array<SourceRow>>(() => {
    const counts = new Map<string, number>();
    for (const mesh of meshes.data ?? []) {
      if (mesh.source_id) {
        counts.set(mesh.source_id, (counts.get(mesh.source_id) ?? 0) + 1);
      }
    }
    return (sources.data ?? []).map((source) => ({ ...source, meshes: counts.get(source.id) ?? 0 }));
  }, [sources.data, meshes.data]);

  const grant = useGrantTerms("source", rows);
  const savedStatus = useSourceStatus(saved?.source.status ?? "");
  const showEncryption = rows.some((row) => row.ssl === false);
  const columns = useMemo(
    () => [
      col.accessor((row) => sourceTitle(row), {
        id: "label",
        header: formatMessage({ id: "page.sources.list.columns.source", defaultMessage: "Source" }),
        size: 200,
        meta: { icon: RiLinkM },
        cell: (info) => <span className="text-text-primary">{info.getValue()}</span>,
      }),
      col.accessor("server", {
        header: formatMessage({ id: "page.sources.list.columns.server", defaultMessage: "Server" }),
        size: 200,
        meta: { icon: RiServerLine },
        cell: (info) => <span className="font-mono text-text-secondary">{info.getValue()}</span>,
      }),
      ...(showEncryption
        ? [
            col.accessor((row) => row.ssl !== false, {
              id: "encryption",
              header: formatMessage({ id: "page.sources.list.columns.encryption", defaultMessage: "Encryption" }),
              size: 140,
              meta: { icon: RiLock2Line },
              cell: (info) =>
                info.getValue() ? (
                  <span className="text-text-secondary">
                    {formatMessage({ id: "page.sources.list.tls", defaultMessage: "TLS" })}
                  </span>
                ) : (
                  <StateLabel tone="warning">
                    {formatMessage({ id: "page.sources.list.noTls", defaultMessage: "No TLS" })}
                  </StateLabel>
                ),
            }),
          ]
        : []),
      col.accessor("topic", {
        header: formatMessage({ id: "page.sources.list.columns.topic", defaultMessage: "Topic filter" }),
        size: 200,
        meta: { icon: RiHashtag },
        cell: (info) => <span className="font-mono text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("status", {
        header: formatMessage({ id: "page.sources.list.columns.status", defaultMessage: "Status" }),
        size: 160,
        meta: { icon: RiPulseLine },
        cell: (info) => <SourceStatusLabel status={info.getValue()} />,
      }),
      ...grantTermsColumns<SourceRow>({
        enforced: grant.enforced,
        showRenewal: grant.showRenewal,
        version: grant.version,
        meId: me?.id,
        onRenew: setSourceToRenew,
        formatMessage,
        formatDate,
      }),
      col.accessor("meshes", {
        header: formatMessage({ id: "page.sources.list.columns.meshes", defaultMessage: "Meshes" }),
        size: 120,
        meta: { icon: RiNodeTree, align: "end" },
        cell: (info) => <span className="text-text-secondary tabular-nums">{formatNumber(info.getValue())}</span>,
      }),
      col.display({
        id: "actions",
        ...actionsColumn(formatMessage),
        cell: ({ row }) => (
          <RowMenu name={sourceTitle(row.original)}>
            <DropdownMenuItem onClick={() => setSourceToEdit(row.original)}>
              <RiSettings3Line aria-hidden />
              {formatMessage({ id: "page.sources.list.edit", defaultMessage: "Edit source" })}
            </DropdownMenuItem>
            {/* A paused source has no bridge to restart; renewing its terms starts it. */}
            {row.original.paused_at ? null : (
              <DropdownMenuItem onClick={() => setSourceToRestart(row.original)}>
                <RiRestartLine aria-hidden />
                {formatMessage({ id: "page.sources.list.restart", defaultMessage: "Restart source" })}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onClick={() => setSourceToDelete(row.original)}>
              <RiDeleteBinLine aria-hidden />
              {formatMessage({ id: "page.sources.list.delete", defaultMessage: "Delete source" })}
            </DropdownMenuItem>
          </RowMenu>
        ),
      }),
    ],
    [formatDate, formatMessage, formatNumber, me?.id, grant.showRenewal, grant.version, showEncryption, grant.enforced],
  );

  return (
    <>
      <ListFrame
        title={formatMessage(CONSOLE_PAGES.sources.title)}
        action={
          <Button type="button" size="xs" leadingIcon={RiAddLine} onClick={grant.startCreate}>
            {formatMessage({ id: "page.sources.list.addSource", defaultMessage: "Add source" })}
          </Button>
        }
      >
        {saved ? (
          <div className="px-4 pt-4">
            <StatusCopy>
              {saved.action === "created"
                ? formatMessage(
                    {
                      id: "page.sources.list.created",
                      defaultMessage:
                        "{source} was added. Bridge status: {status}. Attach it to a mesh from the mesh's edit dialog.",
                    },
                    { source: sourceTitle(saved.source), status: savedStatus.label },
                  )
                : formatMessage(
                    saved.action === "restarted"
                      ? {
                          id: "page.sources.list.restarted",
                          defaultMessage: "{source} was restarted. Bridge status: {status}.",
                        }
                      : {
                          id: "page.sources.list.updated",
                          defaultMessage: "{source} was saved. Bridge status: {status}.",
                        },
                    { source: sourceTitle(saved.source), status: savedStatus.label },
                  )}
            </StatusCopy>
          </div>
        ) : null}
        <DataTable
          id="sources"
          query={sources}
          loadError={formatMessage({
            id: "page.sources.list.panel.error",
            defaultMessage: "We couldn't load the sources.",
          })}
          data={sources.data && rows}
          columns={columns}
          getRowId={(row) => row.id}
          selection={{
            canSelect: (row) => !row.paused_at,
            rowLabel: (row) =>
              formatMessage(
                { id: "common.dataTable.selectRow", defaultMessage: "Select {name}" },
                { name: sourceTitle(row) },
              ),
            actions: (selected, setSelected) => (
              <Button
                type="button"
                size="xs"
                variant="secondary"
                leadingIcon={RiRestartLine}
                onClick={() => setBulkRestart({ sources: selected, setSelected })}
              >
                {formatMessage({ id: "feature.source.bulkRestart.confirm", defaultMessage: "Restart" })}
              </Button>
            ),
          }}
          empty={formatMessage({
            id: "page.sources.list.empty",
            defaultMessage: "No sources yet. Add one to bridge a topic from another broker.",
          })}
        />
      </ListFrame>
      <DialogPresence>{grant.termsDialog ? <TermsDialog {...grant.termsDialog} /> : null}</DialogPresence>
      <DialogPresence>
        {grant.createDialog ? (
          <SourceDialog {...grant.createDialog} onSaved={(source) => setSaved({ source, action: "created" })} />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sourceToEdit ? (
          <SourceDialog
            source={sourceToEdit}
            onClose={() => setSourceToEdit(null)}
            onSaved={(source) => setSaved({ source, action: "updated" })}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sourceToRenew ? (
          <RenewTermsDialog
            kind="source"
            entity={{ id: sourceToRenew.id, name: sourceTitle(sourceToRenew) }}
            onClose={() => setSourceToRenew(null)}
            onRenewed={(source) => setSaved({ source, action: "updated" })}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sourceToRestart ? (
          <RestartSourceDialog
            source={sourceToRestart}
            onClose={() => setSourceToRestart(null)}
            onRestarted={(source) => setSaved({ source, action: "restarted" })}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {bulkRestart ? (
          <BulkRestartDialog
            sources={bulkRestart.sources}
            onFinished={(failed) => bulkRestart.setSelected(failed.map((source) => source.id))}
            onClose={() => setBulkRestart(null)}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sourceToDelete ? (
          <DeleteSourceDialog
            source={sourceToDelete}
            attachedMeshes={(meshes.data ?? [])
              .filter((mesh) => mesh.source_id === sourceToDelete.id)
              .map((mesh) => ({ id: mesh.id, title: meshTitle(mesh) }))}
            loading={meshes.isPending}
            onInUse={() => void meshes.refetch()}
            onClose={() => setSourceToDelete(null)}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
