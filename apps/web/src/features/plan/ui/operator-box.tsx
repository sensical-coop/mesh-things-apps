import type { Plan } from "@mtt/contracts";
import { Frame, FramePanel } from "@mtt/ui/vendor/reui/frame";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { SettingRow } from "@/components/setting-row";
import { canRequestOperator } from "@/features/auth/principal";
import { useMe } from "@/features/auth/use-me";
import { useEuros } from "@/hooks/use-euros";
import { routes } from "@/router";

/** Leads a member to the operator request, with the plans that take the role and what it adds to them. */
export function OperatorBox({ plans }: { plans: ReadonlyArray<Plan> }): ReactElement | null {
  const { formatMessage, formatList } = useIntl();
  const euros = useEuros();
  const { me } = useMe();
  const offered = plans.flatMap(({ name, operator_monthly_price: price }) =>
    price == null ? [] : [{ name, price: Number(price) }],
  );
  if (!canRequestOperator(me) || offered.length === 0) {
    return null;
  }
  const lowest = Math.min(...offered.map(({ price }) => price));
  return (
    <Frame className="shadow-card">
      <FramePanel className="@container">
        <SettingRow
          title={formatMessage({ id: "feature.plan.operator.title", defaultMessage: "Need your data somewhere else?" })}
          description={formatMessage(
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
          )}
        >
          <RouterButtonLink to={routes.profile} search={{ tab: "access" }} variant="secondary" size="xs">
            {formatMessage({ id: "feature.plan.operator.action", defaultMessage: "Request operator role" })}
          </RouterButtonLink>
        </SettingRow>
      </FramePanel>
    </Frame>
  );
}
