import type { OperatorRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision, OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiCalendarLine, RiCheckboxCircleLine, RiInformationLine, RiUserLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { OPERATOR_REQUEST_STATUSES } from "@/features/operator-request/model";
import type { OperatorRequestStatusFilter } from "@/features/operator-request/model";
import { useOperatorRequestsQuery } from "@/features/operator-request/queries";
import { DecideOperatorRequestDialog } from "@/features/operator-request/ui/decide-operator-request-dialog";
import { OperatorRequestStatusChip } from "@/features/operator-request/ui/operator-request-status-chip";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<OperatorRequestAdmin>();

export function OperatorRequestsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const tableLabels = useDataTableLabels();
  const [status, setStatus] = useState<OperatorRequestStatusFilter>(OperatorRequestStatus.Pending);
  const requests = useOperatorRequestsQuery({ status });
  const [deciding, setDeciding] = useState<{ request: OperatorRequestAdmin; decision: OperatorRequestDecision } | null>(
    null,
  );
  const statusLabels: Record<OperatorRequestStatusFilter, string> = {
    [OperatorRequestStatus.Pending]: formatMessage({
      id: "page.operatorRequests.filter.pending",
      defaultMessage: "Pending",
    }),
    [OperatorRequestStatus.Approved]: formatMessage({
      id: "page.operatorRequests.filter.approved",
      defaultMessage: "Approved",
    }),
    [OperatorRequestStatus.Rejected]: formatMessage({
      id: "page.operatorRequests.filter.rejected",
      defaultMessage: "Rejected",
    }),
    all: formatMessage({ id: "page.operatorRequests.filter.all", defaultMessage: "All" }),
  };

  const columns = useMemo(
    () => [
      col.accessor("owner_name", {
        header: formatMessage({ id: "page.operatorRequests.columns.requester", defaultMessage: "Requester" }),
        meta: { icon: RiUserLine },
        cell: (info) => (
          <span className="flex flex-col">
            <Link
              to={routes.operatorRequest}
              params={{ requestId: info.row.original.id }}
              className="rounded-full text-text-primary outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {info.getValue()}
            </Link>
            <span className="text-caption-1-regular text-text-tertiary">{info.row.original.owner_email}</span>
          </span>
        ),
      }),
      col.accessor("reason", {
        header: formatMessage({ id: "page.operatorRequests.columns.reason", defaultMessage: "Reason" }),
        meta: { icon: RiInformationLine },
        enableSorting: false,
        cell: (info) => <span className="line-clamp-2 max-w-md text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("created_at", {
        header: formatMessage({ id: "page.operatorRequests.columns.requested", defaultMessage: "Requested" }),
        meta: { icon: RiCalendarLine },
        cell: (info) => <span className="text-text-secondary">{formatWhen(info.getValue())}</span>,
      }),
      col.accessor("status", {
        header: formatMessage({ id: "page.operatorRequests.columns.status", defaultMessage: "Status" }),
        meta: { icon: RiCheckboxCircleLine },
        cell: (info) => <OperatorRequestStatusChip status={info.getValue()} />,
      }),
      col.display({
        id: "actions",
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.operatorRequests.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        enableSorting: false,
        meta: { align: "end" },
        cell: ({ row }) =>
          row.original.status === OperatorRequestStatus.Pending ? (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="xs"
                onClick={() => setDeciding({ request: row.original, decision: OperatorRequestDecision.Approve })}
              >
                {formatMessage({ id: "page.operatorRequests.approve", defaultMessage: "Approve" })}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="secondary"
                onClick={() => setDeciding({ request: row.original, decision: OperatorRequestDecision.Reject })}
              >
                {formatMessage({ id: "page.operatorRequests.reject", defaultMessage: "Reject" })}
              </Button>
            </div>
          ) : null,
      }),
    ],
    [formatMessage, formatWhen],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.operatorRequests.title", defaultMessage: "Operator requests" })}
        description={
          requests.error
            ? formatMessage({
                id: "page.operatorRequests.panel.error",
                defaultMessage: "Requests didn't load. Check your connection and try again.",
              })
            : formatMessage({
                id: "page.operatorRequests.panel.description",
                defaultMessage: "Operators can bridge other brokers in as sources. Approving grants the role at once.",
              })
        }
      >
        <div
          className="flex flex-wrap gap-2 p-4"
          role="group"
          aria-label={formatMessage({ id: "page.operatorRequests.filter.label", defaultMessage: "Status" })}
        >
          {OPERATOR_REQUEST_STATUSES.map((value) => (
            <Button
              key={value}
              type="button"
              size="xs"
              variant={status === value ? "primary" : "secondary"}
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {statusLabels[value]}
            </Button>
          ))}
        </div>
        {requests.isPending ? <SkeletonRows /> : null}
        {requests.error || requests.isPending ? null : (
          <DataTable
            {...tableLabels}
            data={requests.data}
            columns={columns}
            getRowId={(row) => row.id}
            empty={
              status === OperatorRequestStatus.Pending
                ? formatMessage({ id: "page.operatorRequests.empty.pending", defaultMessage: "No requests waiting." })
                : formatMessage({ id: "page.operatorRequests.empty.other", defaultMessage: "No requests here." })
            }
          />
        )}
      </ListFrame>
      <DecideOperatorRequestDialog
        request={deciding?.request ?? null}
        decision={deciding?.decision ?? OperatorRequestDecision.Approve}
        onClose={() => setDeciding(null)}
      />
    </>
  );
}
