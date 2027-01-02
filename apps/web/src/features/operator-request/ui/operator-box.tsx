import type { Plan } from "@mtt/contracts";
import { OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FramePanel } from "@mtt/ui/vendor/reui/frame";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { SettingRow } from "@/components/setting-row";
import { StatusCopy } from "@/components/status-copy";
import { canRequestOperator } from "@/features/auth/principal";
import { useRefreshMe } from "@/features/auth/queries";
import { useMe } from "@/features/auth/use-me";
import { operatorRequestRepository } from "@/features/operator-request/repository";
import { OperatorRequestStatusLabel } from "@/features/operator-request/ui/operator-request-status-label";
import { RequestOperatorDialog } from "@/features/operator-request/ui/request-operator-dialog";
import { useEuros } from "@/hooks/use-euros";
import { useFormatters } from "@/hooks/use-formatters";

/**
 * Members ask for the operator role here and follow their request. Operators and staff see nothing.
 *
 * `plans` are the ones on offer, to say which take the role and for how much. Leave it out where plans limit nobody.
 */
export function OperatorBox({ plans = [] }: { plans?: ReadonlyArray<Plan> }): ReactElement | null {
  const { formatMessage, formatList } = useIntl();
  const { formatWhen } = useFormatters();
  const euros = useEuros();
  const refreshMe = useRefreshMe();
  const { me, isOperator } = useMe();
  const [asking, setAsking] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const canRequest = canRequestOperator(me);
  // While pending, check back now and then, so an approval shows up without a reload.
  const mine = useQuery({
    ...operatorRequestRepository.mine(),
    enabled: canRequest,
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === OperatorRequestStatus.Pending ? 30_000 : false),
  });
  const approved = mine.data?.status === OperatorRequestStatus.Approved;
  useEffect(() => {
    // Approved: the role changed, so refresh `me` and the Sources tab appears.
    if (approved && !isOperator) {
      void refreshMe();
    }
  }, [approved, isOperator, refreshMe]);

  if (!canRequest) {
    return null;
  }

  const request = mine.data;
  const canAsk = request === null || request?.status === OperatorRequestStatus.Rejected;
  const offered = plans.flatMap(({ name, operator_monthly_price: price }) =>
    price == null ? [] : [{ name, price: Number(price) }],
  );
  const lowest = Math.min(...offered.map(({ price }) => price));

  return (
    <Frame className="shadow-card">
      <FramePanel className="@container">
        <div ref={boxRef} tabIndex={-1} className="flex flex-col gap-4 outline-hidden">
          <SettingRow
            title={
              offered.length > 0
                ? formatMessage({ id: "feature.plan.operator.title", defaultMessage: "Need your data somewhere else?" })
                : formatMessage({ id: "feature.operatorRequest.panel.title", defaultMessage: "Operator role" })
            }
            description={
              offered.length > 0
                ? formatMessage(
                    {
                      id: "feature.plan.operator.text",
                      defaultMessage:
                        "Operators on the {plans} plan can add real-time data connectors {from, select, true {from} other {for}} {price} a month.",
                    },
                    {
                      plans: formatList(
                        offered.map(({ name }) => name),
                        { type: "disjunction" },
                      ),
                      from: offered.some(({ price }) => price !== lowest),
                      price: euros(lowest),
                    },
                  )
                : formatMessage({
                    id: "feature.operatorRequest.panel.memberDescription",
                    defaultMessage:
                      "Operators can connect other MQTT brokers as sources. An administrator reviews each request.",
                  })
            }
          >
            {canAsk ? (
              <Button type="button" variant="secondary" size="xs" onClick={() => setAsking(true)}>
                {formatMessage({
                  id: "feature.operatorRequest.panel.submit",
                  defaultMessage: "Request operator role",
                })}
              </Button>
            ) : null}
          </SettingRow>
          {request ? (
            <div className="flex flex-col gap-2 border-t border-separator-border pt-4">
              <p className="flex flex-wrap items-center gap-2 text-body-regular text-text-primary">
                {formatMessage(
                  { id: "feature.operatorRequest.panel.lastRequest", defaultMessage: "Your request from {when}" },
                  { when: formatWhen(request.created_at) },
                )}
                <OperatorRequestStatusLabel status={request.status} />
              </p>
              {request.status === OperatorRequestStatus.Pending ? (
                <StatusCopy>
                  {formatMessage({
                    id: "feature.operatorRequest.panel.pending",
                    defaultMessage: "An administrator will review it. You will receive an email shortly.",
                  })}
                </StatusCopy>
              ) : null}
              {request.decision_note ? (
                <StatusCopy>
                  {formatMessage(
                    { id: "feature.operatorRequest.panel.note", defaultMessage: "Note: {note}" },
                    { note: request.decision_note },
                  )}
                </StatusCopy>
              ) : null}
            </div>
          ) : null}
          {mine.error ? (
            <StatusCopy>
              {formatMessage({
                id: "feature.operatorRequest.panel.loadError",
                defaultMessage: "We couldn't load your request. Try again.",
              })}
            </StatusCopy>
          ) : null}
        </div>
      </FramePanel>
      <DialogPresence>
        {asking ? <RequestOperatorDialog sentFocusRef={boxRef} onClose={() => setAsking(false)} /> : null}
      </DialogPresence>
    </Frame>
  );
}
