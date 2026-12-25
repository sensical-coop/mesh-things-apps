import type { SinkCredentials, SinkRead } from "@mtt/contracts";
import { TermsStanding } from "@mtt/domain/terms/status";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiAddLine,
  RiBroadcastLine,
  RiDeleteBinLine,
  RiFileTextLine,
  RiKey2Line,
  RiNodeTree,
  RiPulseLine,
  RiRefreshLine,
  RiServerLine,
  RiSettings3Line,
  RiUserLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RowMenu } from "@/components/row-menu";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { sinkTitle } from "@/features/sink/model";
import { useSinksQuery } from "@/features/sink/queries";
import { DeleteSinkDialog } from "@/features/sink/ui/delete-sink-dialog";
import { RotateSinkCredentialsDialog } from "@/features/sink/ui/rotate-sink-credentials-dialog";
import { SinkCredentialsDialog } from "@/features/sink/ui/sink-credentials-dialog";
import { SinkDialog } from "@/features/sink/ui/sink-dialog";
import { SinkStatusLabel } from "@/features/sink/ui/sink-status-label";
import { grantTermsStanding } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useSinkTermsQuery } from "@/features/terms/queries";
import { RenewTermsDialog } from "@/features/terms/ui/renew-terms-dialog";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { TermsStandingLabel } from "@/features/terms/ui/terms-standing-label";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { readApiError } from "@/lib/api-errors";

const col = legacyCreateColumnHelper<SinkRead>();

export function SinksPage(): ReactElement {
  const { formatDate, formatMessage, formatNumber } = useIntl();
  const { meId } = useMe();
  // A self-hosted instance asks for no terms: no terms step, column or renewals.
  const enforced = useTermsEnforced();
  const termsEnforced = enforced !== false;
  const currentTerms = useSinkTermsQuery(enforced === true);
  const sinks = useSinksQuery();
  // No broker API on this instance: every sink route answers 404.
  const unavailable = sinks.error ? readApiError(sinks.error).status === 404 : false;
  const tableLabels = useDataTableLabels();
  const [termsOpen, setTermsOpen] = useState(false);
  // Accepted anew for every sink created, and dropped when the create dialog closes.
  const [createOpen, setCreateOpen] = useState(false);
  const [termsAcceptance, setTermsAcceptance] = useState<TermsAcceptance | null>(null);
  const [credentials, setCredentials] = useState<{ value: SinkCredentials; rotated: boolean } | null>(null);
  const [saved, setSaved] = useState<SinkRead | null>(null);
  const [sinkToEdit, setSinkToEdit] = useState<SinkRead | null>(null);
  const [sinkToRotate, setSinkToRotate] = useState<SinkRead | null>(null);
  const [sinkToRenew, setSinkToRenew] = useState<SinkRead | null>(null);
  const [sinkToDelete, setSinkToDelete] = useState<SinkRead | null>(null);

  const streamLabel = useMemo(
    () => ({
      decoded: formatMessage({ id: "page.sinks.list.stream.decoded", defaultMessage: "Decoded" }),
      derived: formatMessage({ id: "page.sinks.list.stream.derived", defaultMessage: "Derived" }),
      alarms: formatMessage({ id: "page.sinks.list.stream.alarms", defaultMessage: "Alarms" }),
    }),
    [formatMessage],
  );

  // Terms in order are the norm, so the column is there only when a sink needs them renewed.
  const termsVersion = currentTerms.data?.version;
  const showRenewal =
    termsEnforced && (sinks.data ?? []).some((row) => grantTermsStanding(row, termsVersion) !== TermsStanding.Ok);
  const columns = useMemo(
    () => [
      col.accessor((row) => sinkTitle(row), {
        id: "label",
        header: formatMessage({ id: "page.sinks.list.columns.sink", defaultMessage: "Sink" }),
        size: 200,
        meta: { icon: RiServerLine },
        cell: (info) => <span className="text-text-primary">{info.getValue()}</span>,
      }),
      col.accessor((row) => row.streams.map((stream) => streamLabel[stream]).join(", "), {
        id: "streams",
        header: formatMessage({ id: "page.sinks.list.columns.streams", defaultMessage: "Sends" }),
        size: 180,
        meta: { icon: RiBroadcastLine },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor((row) => row.mesh_ids.length + row.device_ids.length, {
        id: "from",
        header: formatMessage({ id: "page.sinks.list.columns.from", defaultMessage: "From" }),
        meta: { icon: RiNodeTree },
        cell: (info) => (
          <span className="text-text-secondary">
            {formatMessage(
              {
                id: "page.sinks.list.from",
                defaultMessage:
                  "{meshes, plural, =0 {} one {# mesh} other {# meshes}}{both, select, yes {, } other {}}{devices, plural, =0 {} one {# device} other {# devices}}{none, select, yes {Nothing yet} other {}}",
              },
              {
                meshes: info.row.original.mesh_ids.length,
                devices: info.row.original.device_ids.length,
                both: info.row.original.mesh_ids.length > 0 && info.row.original.device_ids.length > 0 ? "yes" : "no",
                none: info.getValue() === 0 ? "yes" : "no",
              },
            )}
          </span>
        ),
      }),
      col.accessor("connections", {
        header: formatMessage({ id: "page.sinks.list.columns.consumers", defaultMessage: "Consumers" }),
        size: 160,
        meta: { icon: RiUserLine, align: "end" },
        cell: (info) => {
          const consumers = info.getValue();
          return (
            <span className="text-text-secondary tabular-nums">
              {consumers == null ? "—" : formatNumber(consumers)}
            </span>
          );
        },
      }),
      col.accessor((row) => Number(Boolean(row.paused_at)), {
        id: "status",
        header: formatMessage({ id: "page.sinks.list.columns.status", defaultMessage: "Status" }),
        meta: { icon: RiPulseLine },
        cell: (info) => <SinkStatusLabel sink={info.row.original} />,
      }),
      ...(termsEnforced
        ? [
            col.accessor("terms_expires_at", {
              id: "terms",
              header: formatMessage({ id: "page.sinks.list.columns.terms", defaultMessage: "Terms" }),
              size: 160,
              meta: { icon: RiFileTextLine },
              cell: (info) => {
                const until = info.getValue();
                return (
                  <span className="text-text-secondary">
                    {until
                      ? formatMessage(
                          { id: "page.sinks.list.terms.until", defaultMessage: "Until {when}" },
                          { when: formatDate(until, { dateStyle: "medium" }) },
                        )
                      : formatMessage({ id: "page.sinks.list.terms.noLimit", defaultMessage: "No time limit" })}
                  </span>
                );
              },
            }),
          ]
        : []),
      ...(showRenewal
        ? [
            col.accessor((row) => grantTermsStanding(row, termsVersion) !== TermsStanding.Ok, {
              id: "renewal",
              header: formatMessage({ id: "page.sinks.list.columns.renewal", defaultMessage: "Renewal" }),
              size: 220,
              meta: { icon: RiRefreshLine },
              cell: ({ row: { original: row }, getValue }) =>
                getValue() ? (
                  <span className="flex items-center gap-2 @max-xl/table:flex-wrap @max-xl/table:justify-end">
                    <TermsStandingLabel standing={grantTermsStanding(row, termsVersion)} />
                    {/* Only the operator who created a sink accepts its terms. */}
                    {row.created_by_id === meId ? (
                      <Button type="button" size="xs" variant="secondary" onClick={() => setSinkToRenew(row)}>
                        {formatMessage({ id: "page.sinks.list.renew", defaultMessage: "Renew" })}
                      </Button>
                    ) : null}
                  </span>
                ) : null,
            }),
          ]
        : []),
      col.display({
        id: "actions",
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.sinks.list.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        enableSorting: false,
        size: 80,
        meta: { align: "end", pinned: true },
        cell: ({ row }) => (
          <RowMenu name={sinkTitle(row.original)}>
            <DropdownMenuItem onClick={() => setSinkToEdit(row.original)}>
              <RiSettings3Line aria-hidden />
              {formatMessage({ id: "page.sinks.list.edit", defaultMessage: "Edit sink" })}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setSinkToRotate(row.original)}>
              <RiKey2Line aria-hidden />
              {formatMessage({ id: "page.sinks.list.rotate", defaultMessage: "Issue a new password" })}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setSinkToDelete(row.original)}>
              <RiDeleteBinLine aria-hidden />
              {formatMessage({ id: "page.sinks.list.delete", defaultMessage: "Delete sink" })}
            </DropdownMenuItem>
          </RowMenu>
        ),
      }),
    ],
    [formatDate, formatMessage, formatNumber, meId, showRenewal, termsVersion, termsEnforced, streamLabel],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.sinks.list.title", defaultMessage: "Sinks" })}
        description={
          unavailable
            ? formatMessage({
                id: "page.sinks.list.panel.unavailable",
                defaultMessage:
                  "This instance doesn't offer sinks. It has no broker for third parties to subscribe to.",
              })
            : formatMessage({
                id: "page.sinks.list.panel.description",
                defaultMessage: "Each sink has its own credentials and topics.",
              })
        }
        action={
          unavailable ? undefined : (
            <Button
              type="button"
              size="small"
              leadingIcon={RiAddLine}
              onClick={() => (termsEnforced ? setTermsOpen(true) : setCreateOpen(true))}
            >
              {formatMessage({ id: "page.sinks.list.create", defaultMessage: "Create sink" })}
            </Button>
          )
        }
      >
        {saved ? (
          <div className="px-4 pt-4">
            <StatusCopy>
              {formatMessage(
                { id: "page.sinks.list.saved", defaultMessage: "{sink} was saved." },
                { sink: sinkTitle(saved) },
              )}
            </StatusCopy>
          </div>
        ) : null}
        {unavailable ? null : (
          <LoadError query={sinks} className="px-5 py-4">
            {formatMessage({ id: "page.sinks.list.panel.error", defaultMessage: "Sinks didn't load." })}
          </LoadError>
        )}
        {sinks.error && !sinks.data ? null : (
          <DataTable
            id="sinks"
            {...tableLabels}
            data={sinks.data}
            columns={columns}
            getRowId={(row) => row.id}
            empty={formatMessage({
              id: "page.sinks.list.empty",
              defaultMessage: "No sinks yet. Create one to publish readings for another service.",
            })}
          />
        )}
      </ListFrame>
      <TermsDialog
        open={termsOpen}
        kind="sink"
        onClose={() => setTermsOpen(false)}
        onAccepted={(acceptance) => {
          setTermsOpen(false);
          setTermsAcceptance(acceptance);
          setCreateOpen(true);
        }}
      />
      <SinkDialog
        open={createOpen}
        termsAcceptance={termsAcceptance}
        onClose={() => {
          setCreateOpen(false);
          setTermsAcceptance(null);
        }}
        onCreated={(created) => setCredentials({ value: created, rotated: false })}
        onSaved={setSaved}
      />
      {sinkToEdit ? (
        <SinkDialog
          open
          sink={sinkToEdit}
          onClose={() => setSinkToEdit(null)}
          onCreated={() => undefined}
          onSaved={setSaved}
        />
      ) : null}
      <SinkCredentialsDialog
        credentials={credentials?.value ?? null}
        rotated={credentials?.rotated ?? false}
        onClose={() => setCredentials(null)}
      />
      <RotateSinkCredentialsDialog
        sink={sinkToRotate}
        onClose={() => setSinkToRotate(null)}
        onRotated={(rotated) => {
          setSinkToRotate(null);
          setCredentials({ value: rotated, rotated: true });
        }}
      />
      <RenewTermsDialog
        kind="sink"
        entity={sinkToRenew && { id: sinkToRenew.id, name: sinkTitle(sinkToRenew) }}
        onClose={() => setSinkToRenew(null)}
        onRenewed={setSaved}
      />
      <DeleteSinkDialog
        key={sinkToDelete?.id ?? "none"}
        sink={sinkToDelete}
        onClose={() => setSinkToDelete(null)}
        onEdit={() => {
          setSinkToEdit(sinkToDelete);
          setSinkToDelete(null);
        }}
      />
    </>
  );
}
