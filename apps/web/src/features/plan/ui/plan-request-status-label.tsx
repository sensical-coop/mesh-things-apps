import type { PlanRequest } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { PlanRequestStage, planRequestStage } from "@/features/plan/model";

export type PlanRequestStatusLabelProps = {
  request: Pick<PlanRequest, "status" | "awaiting_start" | "ended_at">;
};

export function PlanRequestStatusLabel({ request }: PlanRequestStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const stage = planRequestStage(request);
  const labels = {
    [PlanRequestStage.Pending]: formatMessage({ id: "feature.plan.status.pending", defaultMessage: "Pending" }),
    [PlanRequestStage.ReadyToStart]: formatMessage({
      id: "feature.plan.status.readyToStart",
      defaultMessage: "Ready to start",
    }),
    [PlanRequestStage.Started]: formatMessage({ id: "feature.plan.status.started", defaultMessage: "Started" }),
    [PlanRequestStage.Ended]: formatMessage({ id: "feature.plan.status.ended", defaultMessage: "Ended" }),
    [PlanRequestStage.Rejected]: formatMessage({ id: "feature.plan.status.rejected", defaultMessage: "Rejected" }),
  };
  // Pending waits on a superuser and ready to start on its owner: both need someone to look.
  const tone = {
    [PlanRequestStage.Pending]: "warning",
    [PlanRequestStage.ReadyToStart]: "warning",
    [PlanRequestStage.Started]: "success",
    [PlanRequestStage.Ended]: undefined,
    [PlanRequestStage.Rejected]: undefined,
  } as const;
  return <StateLabel tone={tone[stage]}>{labels[stage]}</StateLabel>;
}
