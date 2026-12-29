import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { routes } from "@/router";
import { useMyPlanQuery } from "../queries";

/** The console header's plan, which leads to every plan and the request for another. */
export function HeaderPlan(): ReactElement | null {
  const { formatMessage } = useIntl();
  const plan = useMyPlanQuery().data;

  if (!plan?.limits_enabled) {
    return null;
  }

  return (
    <Link
      to={routes.profile}
      search={{ tab: "plan" }}
      aria-label={formatMessage(
        { id: "feature.plan.header.open", defaultMessage: "{plan} plan. See plans" },
        { plan: plan.plan.name },
      )}
      className="flex h-10 max-w-40 shrink-0 items-center rounded-full px-2 outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
    >
      <StateLabel>
        {formatMessage({ id: "feature.plan.header.current", defaultMessage: "{plan} plan" }, { plan: plan.plan.name })}
      </StateLabel>
    </Link>
  );
}
