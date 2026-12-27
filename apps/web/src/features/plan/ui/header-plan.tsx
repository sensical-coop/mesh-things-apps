import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { StateLabel } from "@/components/state-label";
import { routes } from "@/router";
import { canAskForPlan, needsHigherPlan } from "../model";
import { useMyPlanQuery, useMyPlanRequestQuery } from "../queries";

/** The console header's plan, with the way to a higher one while it would help and none has been asked for. */
export function HeaderPlan(): ReactElement | null {
  const { formatMessage } = useIntl();
  const plan = useMyPlanQuery().data;
  const request = useMyPlanRequestQuery();

  if (!plan?.limits_enabled) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="flex max-w-40 max-md:hidden">
        <StateLabel>
          {formatMessage(
            { id: "feature.plan.header.current", defaultMessage: "{plan} plan" },
            { plan: plan.plan.name },
          )}
        </StateLabel>
      </span>
      {request.isSuccess && canAskForPlan(request.data) && needsHigherPlan(plan) ? (
        <RouterButtonLink to={routes.profile} hash="plan" variant="secondary" size="2xs">
          {formatMessage({ id: "feature.plan.header.upgrade", defaultMessage: "Upgrade" })}
        </RouterButtonLink>
      ) : null}
    </div>
  );
}
