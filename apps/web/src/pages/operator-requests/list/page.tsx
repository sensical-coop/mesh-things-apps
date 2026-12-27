import type { OperatorRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision, OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiCalendarLine, RiCheckboxCircleLine, RiInformationLine, RiMailLine, RiUserLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RowLink } from "@/components/row-link";
import { SegmentedFilter } from "@/components/segmented-filter";
import { OPERATOR_REQUEST_STATUSES } from "@/features/operator-request/model";
import type { OperatorRequestStatusFilter } from "@/features/operator-request/model";
import { useOperatorRequestsQuery } from "@/features/operator-request/queries";
import { DecideOperatorRequestDialog } from "@/features/operator-request/ui/decide-operator-request-dialog";
import type { OperatorRequestDeciding } from "@/features/operator-request/ui/decide-operator-request-dialog";
import { OperatorRequestStatusLabel } from "@/features/operator-request/ui/operator-request-status-label";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<OperatorRequestAdmin>();

export function OperatorRequestsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const [status, setStatus] = useState<OperatorRequestStatusFilter>(OperatorRequestStatus.Pending);
  const requests = useOperatorRequestsQuery({ status });
  const [deciding, setDeciding] = useState<OperatorRequestDeciding | null>(null);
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
        size: 180,
        meta: { icon: RiUserLine },
        cell: (info) => (
          <RowLink to={routes.operatorRequest} params={{ requestId: info.row.original.id }}>
            {info.getValue()}
          </RowLink>
        ),
      }),
      col.accessor("owner_email", {
        header: formatMessage({ id: "page.operatorRequests.columns.email", defaultMessage: "Email" }),
        size: 220,
        meta: { icon: RiMailLine },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("reason", {
        header: formatMessage({ id: "page.operatorRequests.columns.reason", defaultMessage: "Reason" }),
        size: 280,
        meta: { icon: RiInformationLine },
        enableSorting: false,
        cell: (info) => (
          <span className="line-clamp-2 max-w-md whitespace-normal text-text-secondary @max-xl/table:text-start">
            {info.getValue()}
          </span>
        ),
      }),
      col.accessor("created_at", {
        header: formatMessage({ id: "page.operatorRequests.columns.requested", defaultMessage: "Requested" }),
        size: 180,
        meta: { icon: RiCalendarLine },
        cell: (info) => <span className="text-text-secondary">{formatWhen(info.getValue())}</span>,
      }),
      col.accessor("status", {
        header: formatMessage({ id: "page.operatorRequests.columns.status", defaultMessage: "Status" }),
        meta: { icon: RiCheckboxCircleLine },
        cell: (info) => <OperatorRequestStatusLabel status={info.getValue()} />,
      }),
      col.display({
        id: "actions",
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.operatorRequests.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        enableSorting: false,
        size: 190,
        meta: { align: "end", pinned: true },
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
        description={formatMessage({
          id: "page.operatorRequests.panel.description",
          defaultMessage: "Operators can bridge other brokers in as sources. Approving grants the role at once.",
        })}
        toolbar={
          <SegmentedFilter
            label={formatMessage({ id: "page.operatorRequests.filter.label", defaultMessage: "Status" })}
            options={OPERATOR_REQUEST_STATUSES}
            optionLabels={statusLabels}
            value={status}
            onChange={setStatus}
          />
        }
      >
        <LoadError query={requests} className="px-5 py-4">
          {formatMessage({ id: "page.operatorRequests.panel.error", defaultMessage: "Requests didn't load." })}
        </LoadError>
        {requests.error && !requests.data ? null : (
          <DataTable
            id="operator-requests"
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
      <DecideOperatorRequestDialog deciding={deciding} onClose={() => setDeciding(null)} />
    </>
  );
}
