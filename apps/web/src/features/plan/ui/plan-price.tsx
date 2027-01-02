import type { Plan } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useEuros } from "@/hooks/use-euros";
import { monthsFree } from "../model";

/** A plan's price per month, and per year where the plan has one. */
export function PlanPrice({ plan }: { plan: Plan }): ReactElement {
  const { formatMessage } = useIntl();
  const euros = useEuros();
  const { monthly_price: monthly, yearly_price: yearly } = plan;
  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-title-1-medium text-text-primary tabular-nums">
          {monthly == null
            ? formatMessage({ id: "feature.plan.price.agreed", defaultMessage: "As agreed" })
            : euros(monthly)}
        </span>{" "}
        {monthly == null ? null : (
          <span className="text-caption-1-regular text-text-secondary">
            {formatMessage({ id: "feature.plan.price.perMonth", defaultMessage: "per month" })}
          </span>
        )}
      </p>
      {Number(yearly) > 0 ? (
        <p className="text-caption-1-regular text-pretty text-text-secondary">
          {formatMessage(
            {
              id: "feature.plan.price.perYear",
              defaultMessage:
                "{months, plural, =0 {{price} per year} one {{price} per year, # month free} other {{price} per year, # months free}}",
            },
            { price: euros(yearly!), months: monthsFree(plan) },
          )}
        </p>
      ) : null}
    </div>
  );
}
