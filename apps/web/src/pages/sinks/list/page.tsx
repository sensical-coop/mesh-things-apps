import type { SinkCredentials, SinkRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiAddLine,
  RiBroadcastLine,
  RiDeleteBinLine,
  RiKey2Line,
  RiNodeTree,
  RiPulseLine,
  RiServerLine,
  RiSettings3Line,
  RiUserLine,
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
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { sinkTitle } from "@/features/sink/model";
import { useSinksQuery } from "@/features/sink/queries";
import { DeleteSinkDialog } from "@/features/sink/ui/delete-sink-dialog";
import { RotateSinkCredentialsDialog } from "@/features/sink/ui/rotate-sink-credentials-dialog";
import { SinkCredentialsDialog } from "@/features/sink/ui/sink-credentials-dialog";
import { SinkDialog } from "@/features/sink/ui/sink-dialog";
import { SinkStatusLabel } from "@/features/sink/ui/sink-status-label";
import { grantTermsColumns } from "@/features/terms/ui/grant-terms-columns";
import { RenewTermsDialog } from "@/features/terms/ui/renew-terms-dialog";
import { TermsDialog } from "@/features/terms/ui/terms-dialog";
import { useGrantTerms } from "@/features/terms/use-grant-terms";
import { readApiError } from "@/lib/api-errors";

const col = legacyCreateColumnHelper<SinkRead>();

export function SinksPage(): ReactElement {
  const { formatDate, formatMessage, formatNumber } = useIntl();
  const { me } = useMe();
  const sinks = useSinksQuery();
  // No broker API on this instance: every sink route answers 404.
  const unavailable = sinks.error ? readApiError(sinks.error).status === 404 : false;
  const grant = useGrantTerms("sink", sinks.data ?? []);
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
      ...grantTermsColumns<SinkRead>({
        enforced: grant.enforced,
        showRenewal: grant.showRenewal,
        version: grant.version,
        meId: me?.id,
        onRenew: setSinkToRenew,
        formatMessage,
        formatDate,
      }),
      col.display({
        id: "actions",
        ...actionsColumn(formatMessage),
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
    [formatDate, formatMessage, formatNumber, me?.id, grant.showRenewal, grant.version, grant.enforced, streamLabel],
  );

  return (
    <>
      <ListFrame
        title={formatMessage(CONSOLE_PAGES.sinks.title)}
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
            <Button type="button" size="xs" leadingIcon={RiAddLine} onClick={grant.startCreate}>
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
        <DataTable
          id="sinks"
          query={sinks}
          loadError={
            unavailable
              ? undefined
              : formatMessage({ id: "page.sinks.list.panel.error", defaultMessage: "Sinks didn't load." })
          }
          data={sinks.data}
          columns={columns}
          getRowId={(row) => row.id}
          empty={formatMessage({
            id: "page.sinks.list.empty",
            defaultMessage: "No sinks yet. Create one to publish readings for another service.",
          })}
        />
      </ListFrame>
      <DialogPresence>{grant.termsDialog ? <TermsDialog {...grant.termsDialog} /> : null}</DialogPresence>
      <DialogPresence>
        {grant.createDialog ? (
          <SinkDialog
            {...grant.createDialog}
            onCreated={(created) => setCredentials({ value: created, rotated: false })}
            onSaved={setSaved}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sinkToEdit ? <SinkDialog sink={sinkToEdit} onClose={() => setSinkToEdit(null)} onSaved={setSaved} /> : null}
      </DialogPresence>
      <DialogPresence>
        {credentials ? (
          <SinkCredentialsDialog
            credentials={credentials.value}
            rotated={credentials.rotated}
            onClose={() => setCredentials(null)}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sinkToRotate ? (
          <RotateSinkCredentialsDialog
            sink={sinkToRotate}
            onClose={() => setSinkToRotate(null)}
            onRotated={(rotated) => {
              setSinkToRotate(null);
              setCredentials({ value: rotated, rotated: true });
            }}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sinkToRenew ? (
          <RenewTermsDialog
            kind="sink"
            entity={{ id: sinkToRenew.id, name: sinkTitle(sinkToRenew) }}
            onClose={() => setSinkToRenew(null)}
            onRenewed={setSaved}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {sinkToDelete ? (
          <DeleteSinkDialog
            sink={sinkToDelete}
            onClose={() => setSinkToDelete(null)}
            onEdit={() => {
              setSinkToEdit(sinkToDelete);
              setSinkToDelete(null);
            }}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
