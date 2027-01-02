import type { PlanRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision, OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiInformationLine,
  RiMailLine,
  RiPriceTag3Line,
  RiTimerLine,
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
import { SegmentedFilter } from "@/components/segmented-filter";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { PLAN_REQUEST_STATUSES, PlanRequestStage, planRequestStage } from "@/features/plan/model";
import type { PlanRequestStatusFilter } from "@/features/plan/model";
import { usePlanRequestsQuery } from "@/features/plan/queries";
import { DecidePlanRequestDialog } from "@/features/plan/ui/decide-plan-request-dialog";
import type { PlanRequestDeciding } from "@/features/plan/ui/decide-plan-request-dialog";
import { PlanRequestStatusLabel } from "@/features/plan/ui/plan-request-status-label";
import { useFormatters } from "@/hooks/use-formatters";

const col = legacyCreateColumnHelper<PlanRequestAdmin>();

export function PlanRequestsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const [status, setStatus] = useState<PlanRequestStatusFilter>(OperatorRequestStatus.Pending);
  const requests = usePlanRequestsQuery({ status });
  const [deciding, setDeciding] = useState<PlanRequestDeciding | null>(null);
  // A decision can be saved after its dialog was dismissed, and must not close one opened since.
  const closeDeciding = () => setDeciding((current) => (current === deciding ? null : current));
  const statusLabels: Record<PlanRequestStatusFilter, string> = {
    [OperatorRequestStatus.Pending]: formatMessage({
      id: "page.planRequests.filter.pending",
      defaultMessage: "Pending",
    }),
    [OperatorRequestStatus.Approved]: formatMessage({
      id: "page.planRequests.filter.approved",
      defaultMessage: "Approved",
    }),
    [OperatorRequestStatus.Rejected]: formatMessage({
      id: "page.planRequests.filter.rejected",
      defaultMessage: "Rejected",
    }),
    all: formatMessage({ id: "page.planRequests.filter.all", defaultMessage: "All" }),
  };

  const columns = useMemo(
    () => [
      col.accessor("owner_name", {
        header: formatMessage({ id: "page.planRequests.columns.requester", defaultMessage: "Requester" }),
        size: 180,
        meta: { icon: RiUserLine },
        cell: (info) => <span className="text-text-primary">{info.getValue()}</span>,
      }),
      col.accessor("plan_name", {
        header: formatMessage({ id: "page.planRequests.columns.plan", defaultMessage: "Plan" }),
        size: 120,
        meta: { icon: RiPriceTag3Line },
      }),
      col.accessor("months", {
        header: formatMessage({ id: "page.planRequests.columns.months", defaultMessage: "Months" }),
        size: 115,
        meta: { icon: RiTimerLine, align: "end" },
        cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
      }),
      col.display({
        id: "status",
        header: formatMessage({ id: "page.planRequests.columns.status", defaultMessage: "Status" }),
        size: 160,
        meta: { icon: RiCheckboxCircleLine },
        cell: ({ row }) => <PlanRequestStatusLabel request={row.original} />,
      }),
      col.accessor("created_at", {
        header: formatMessage({ id: "page.planRequests.columns.requested", defaultMessage: "Requested" }),
        size: 170,
        meta: { icon: RiCalendarLine },
        cell: (info) => <span className="text-text-secondary">{formatWhen(info.getValue())}</span>,
      }),
      col.accessor("reason", {
        header: formatMessage({ id: "page.planRequests.columns.reason", defaultMessage: "Reason" }),
        size: 260,
        meta: { icon: RiInformationLine },
        enableSorting: false,
        cell: (info) => (
          <span className="line-clamp-2 max-w-md whitespace-normal text-text-secondary @max-xl/table:text-start">
            {info.getValue()}
          </span>
        ),
      }),
      col.accessor("owner_email", {
        header: formatMessage({ id: "page.planRequests.columns.email", defaultMessage: "Email" }),
        size: 220,
        meta: { icon: RiMailLine },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.display({
        id: "actions",
        ...actionsColumn(formatMessage),
        size: 190,
        cell: ({ row }) => {
          const stage = planRequestStage(row.original);
          if (stage === PlanRequestStage.ReadyToStart) {
            return (
              <Button
                type="button"
                size="xs"
                variant="secondary"
                onClick={() => setDeciding({ request: row.original, decision: OperatorRequestDecision.Reject })}
              >
                {formatMessage({ id: "page.planRequests.withdraw", defaultMessage: "Withdraw approval" })}
              </Button>
            );
          }
          return stage === PlanRequestStage.Pending ? (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="xs"
                onClick={() => setDeciding({ request: row.original, decision: OperatorRequestDecision.Approve })}
              >
                {formatMessage({ id: "page.planRequests.approve", defaultMessage: "Approve" })}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="secondary"
                onClick={() => setDeciding({ request: row.original, decision: OperatorRequestDecision.Reject })}
              >
                {formatMessage({ id: "page.planRequests.reject", defaultMessage: "Reject" })}
              </Button>
            </div>
          ) : null;
        },
      }),
    ],
    [formatMessage, formatWhen],
  );

  return (
    <>
      <ListFrame
        title={formatMessage(CONSOLE_PAGES.planRequests.title)}
        description={formatMessage({
          id: "page.planRequests.panel.description",
          defaultMessage:
            "Approving a request does not change the plan yet. The requester starts it when they're ready, and the months count from that day.",
        })}
        toolbar={
          <SegmentedFilter
            label={formatMessage({ id: "page.planRequests.filter.label", defaultMessage: "Status" })}
            options={PLAN_REQUEST_STATUSES}
            optionLabels={statusLabels}
            value={status}
            onChange={setStatus}
          />
        }
      >
        <DataTable
          id="plan-requests"
          query={requests}
          loadError={formatMessage({
            id: "page.planRequests.panel.error",
            defaultMessage: "We couldn't load the requests.",
          })}
          data={requests.data}
          columns={columns}
          getRowId={(row) => row.id}
          empty={
            status === OperatorRequestStatus.Pending
              ? formatMessage({ id: "page.planRequests.empty.pending", defaultMessage: "No pending requests." })
              : formatMessage({ id: "page.planRequests.empty.other", defaultMessage: "No requests in this list." })
          }
        />
      </ListFrame>
      <DialogPresence>
        {deciding ? <DecidePlanRequestDialog deciding={deciding} onClose={closeDeciding} /> : null}
      </DialogPresence>
    </>
  );
}
