import type { SourceRead } from "@mtt/contracts";
import { TermsStanding } from "@mtt/domain/terms/status";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiAddLine,
  RiFileTextLine,
  RiHashtag,
  RiLinkM,
  RiNodeTree,
  RiPulseLine,
  RiRestartLine,
  RiServerLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DeleteButton } from "@/components/delete-button";
import { ListFrame } from "@/components/list-frame";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { useMeshesQuery } from "@/features/mesh/queries";
import { sourceTitle } from "@/features/source/model";
import { useSourcesQuery } from "@/features/source/queries";
import { BulkRestartDialog } from "@/features/source/ui/bulk-restart-dialog";
import { RestartSourceDialog } from "@/features/source/ui/restart-source-dialog";
import { SourceDialog } from "@/features/source/ui/source-dialog";
import { SourceStatusChip } from "@/features/source/ui/source-status-chip";
import { grantTermsStanding } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useSourceTermsQuery } from "@/features/terms/queries";
import { RenewTermsDialog } from "@/features/terms/ui/renew-terms-dialog";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { TermsStandingChip } from "@/features/terms/ui/terms-standing-chip";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { DeleteSourceDialog } from "./delete-source-dialog";

type SourceRow = SourceRead & { meshes: number };

const col = legacyCreateColumnHelper<SourceRow>();

export function SourcesPage(): ReactElement {
  const { formatDate, formatMessage, formatNumber } = useIntl();
  const { meId } = useMe();
  // A self-hosted instance asks for no terms: no terms step, column or renewals.
  const enforced = useTermsEnforced();
  const termsEnforced = enforced !== false;
  // The current version, to tell a source accepted under older terms.
  const currentTerms = useSourceTermsQuery(enforced === true);
  const sources = useSourcesQuery();
  const meshes = useMeshesQuery();
  const tableLabels = useDataTableLabels();
  const [termsOpen, setTermsOpen] = useState(false);
  // Accepted anew for every source added, and dropped when the add dialog closes.
  const [addOpen, setAddOpen] = useState(false);
  const [termsAcceptance, setTermsAcceptance] = useState<TermsAcceptance | null>(null);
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
        size: 220,
        meta: { icon: RiServerLine },
        cell: (info) => (
          <span className="flex items-center gap-2 font-mono text-text-secondary">
            <span className="truncate">{info.getValue()}</span>
            {/* TLS is the norm, so only a source without it says so. */}
            {info.row.original.ssl === false ? (
              <span className="font-sans text-caption-1-medium text-status-orange-text">
                {formatMessage({ id: "page.sources.list.noTls", defaultMessage: "No TLS" })}
              </span>
            ) : null}
          </span>
        ),
      }),
      col.accessor("topic", {
        header: formatMessage({ id: "page.sources.list.columns.topic", defaultMessage: "Topic filter" }),
        size: 220,
        meta: { icon: RiHashtag },
        cell: (info) => <span className="font-mono text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("status", {
        header: formatMessage({ id: "page.sources.list.columns.status", defaultMessage: "Status" }),
        meta: { icon: RiPulseLine },
        cell: (info) => <SourceStatusChip status={info.getValue()} />,
      }),
      ...(termsEnforced
        ? [
            col.accessor("terms_expires_at", {
              id: "terms",
              header: formatMessage({ id: "page.sources.list.columns.terms", defaultMessage: "Terms" }),
              size: 280,
              meta: { icon: RiFileTextLine },
              cell: (info) => {
                const row = info.row.original;
                const standing = grantTermsStanding(row, currentTerms.data?.version);
                return (
                  <span className="flex items-center gap-2 @max-xl/table:flex-wrap @max-xl/table:justify-end">
                    <span className="text-text-secondary">
                      {row.terms_expires_at
                        ? formatMessage(
                            { id: "page.sources.list.terms.until", defaultMessage: "Until {when}" },
                            { when: formatDate(row.terms_expires_at, { dateStyle: "medium" }) },
                          )
                        : formatMessage({ id: "page.sources.list.terms.noLimit", defaultMessage: "No time limit" })}
                    </span>
                    <TermsStandingChip standing={standing} />
                    {/* Only the operator who created a source accepts its terms. */}
                    {standing !== TermsStanding.Ok && row.created_by_id === meId ? (
                      <Button type="button" size="xs" variant="secondary" onClick={() => setSourceToRenew(row)}>
                        {formatMessage({ id: "page.sources.list.renew", defaultMessage: "Renew" })}
                      </Button>
                    ) : null}
                  </span>
                );
              },
            }),
          ]
        : []),
      col.accessor("meshes", {
        header: formatMessage({ id: "page.sources.list.columns.meshes", defaultMessage: "Meshes" }),
        size: 120,
        meta: { icon: RiNodeTree, align: "end" },
        cell: (info) => <span className="text-text-secondary tabular-nums">{formatNumber(info.getValue())}</span>,
      }),
      col.display({
        id: "actions",
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.sources.list.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        enableSorting: false,
        size: 150,
        meta: { align: "end", pinned: true },
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            <SettingsButton
              label={formatMessage({ id: "page.sources.list.edit", defaultMessage: "Edit source" })}
              onClick={() => setSourceToEdit(row.original)}
            />
            {/* A paused source has no bridge to restart; renewing its terms starts it. */}
            {row.original.paused_at ? null : (
              <Button
                type="button"
                size="xs"
                variant="secondary"
                iconOnly
                leadingIcon={RiRestartLine}
                aria-label={formatMessage({ id: "page.sources.list.restart", defaultMessage: "Restart source" })}
                onClick={() => setSourceToRestart(row.original)}
              />
            )}
            <DeleteButton
              label={formatMessage({ id: "page.sources.list.delete", defaultMessage: "Delete source" })}
              onClick={() => setSourceToDelete(row.original)}
            />
          </div>
        ),
      }),
    ],
    [formatDate, formatMessage, formatNumber, meId, currentTerms.data?.version, termsEnforced],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.sources.list.title", defaultMessage: "Sources" })}
        description={
          sources.error
            ? formatMessage({
                id: "page.sources.list.panel.error",
                defaultMessage: "Sources didn't load. Check your connection to the API and try again.",
              })
            : undefined
        }
        action={
          <Button
            type="button"
            size="small"
            leadingIcon={RiAddLine}
            onClick={() => (termsEnforced ? setTermsOpen(true) : setAddOpen(true))}
          >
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
                    { source: sourceTitle(saved.source), status: saved.source.status },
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
                    { source: sourceTitle(saved.source), status: saved.source.status },
                  )}
            </StatusCopy>
          </div>
        ) : null}
        {sources.isPending ? <SkeletonRows /> : null}
        {sources.error || sources.isPending ? null : (
          <DataTable
            id="sources"
            {...tableLabels}
            data={rows}
            columns={columns}
            getRowId={(row) => row.id}
            selection={{
              // A paused source has no bridge to restart.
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
        )}
      </ListFrame>
      <TermsDialog
        open={termsOpen}
        kind="source"
        onClose={() => setTermsOpen(false)}
        onAccepted={(acceptance) => {
          setTermsOpen(false);
          setTermsAcceptance(acceptance);
          setAddOpen(true);
        }}
      />
      <SourceDialog
        open={addOpen}
        termsAcceptance={termsAcceptance}
        onClose={() => {
          setAddOpen(false);
          setTermsAcceptance(null);
        }}
        onSaved={(source) => setSaved({ source, action: "created" })}
      />
      {sourceToEdit ? (
        <SourceDialog
          open
          source={sourceToEdit}
          onClose={() => setSourceToEdit(null)}
          onSaved={(source) => setSaved({ source, action: "updated" })}
        />
      ) : null}
      <RenewTermsDialog
        kind="source"
        entity={sourceToRenew && { id: sourceToRenew.id, name: sourceTitle(sourceToRenew) }}
        onClose={() => setSourceToRenew(null)}
        onRenewed={(source) => setSaved({ source, action: "updated" })}
      />
      <RestartSourceDialog
        source={sourceToRestart}
        onClose={() => setSourceToRestart(null)}
        onRestarted={(source) => setSaved({ source, action: "restarted" })}
      />
      {bulkRestart ? (
        <BulkRestartDialog
          sources={bulkRestart.sources}
          onFinished={(failed) => bulkRestart.setSelected(failed.map((source) => source.id))}
          onClose={() => setBulkRestart(null)}
        />
      ) : null}
      <DeleteSourceDialog
        key={sourceToDelete?.id ?? "none"}
        source={sourceToDelete}
        onClose={() => setSourceToDelete(null)}
      />
    </>
  );
}
