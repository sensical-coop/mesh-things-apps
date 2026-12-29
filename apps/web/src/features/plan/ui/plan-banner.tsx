import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { useDevicesPageQuery } from "@/features/device/queries";
import { PlanRequestStage, hasDeviceRoom, planRequestStage } from "@/features/plan/model";
import { useMyPlanQuery, useMyPlanRequestQuery } from "@/features/plan/queries";
import { NoticeBar } from "@/features/terms/ui/notice-bar";
import { formatUrlFilter } from "@/lib/filter-url";
import { routes } from "@/router";

const DISMISSED_KEY = "mtt:plan-banner-dismissed";
const BLOCKED_DEVICES = { is_allowed: formatUrlFilter({ operator: "is", values: ["false"] }) };

function readDismissed(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

/**
 * Across the console: a plan that was approved and waits for its owner to start it, then the
 * devices still blocked under it, as no plan allows them by itself. Dismissing one keeps it hidden
 * in this browser until the next approval or plan.
 */
export function PlanBanner(): ReactElement | null {
  const { formatMessage } = useIntl();
  const [dismissed, setDismissed] = useState(readDismissed);
  const plan = useMyPlanQuery().data;
  const request = useMyPlanRequestQuery().data;
  const onPlan = useLocation({
    select: ({ pathname, search }) => pathname === routes.profile && "tab" in search && search.tab === "plan",
  });
  const approved = request && planRequestStage(request) === PlanRequestStage.ReadyToStart ? request : null;
  const active = !approved && plan?.granted && hasDeviceRoom(plan) ? plan : null;
  const notice = approved?.id ?? active?.granted_at;
  // The plan section has the approved request and its start button already.
  const shown = notice != null && notice !== dismissed && !(approved && onPlan);
  const devices = useDevicesPageQuery({ is_allowed: false, limit: 1 }, shown);
  const blocked = devices.data?.count ?? 0;

  // An approval is announced even when the devices did not load.
  if (!shown || devices.isPending || (active && blocked === 0)) {
    return null;
  }

  function dismiss(value: string) {
    setDismissed(value);
    try {
      localStorage.setItem(DISMISSED_KEY, value);
    } catch {
      // Private mode: the notice still closes, but comes back on the next visit.
    }
  }

  return (
    <NoticeBar>
      <p className="min-w-0 flex-1 basis-80 text-body-regular text-text-primary">
        {approved
          ? formatMessage(
              {
                id: "feature.plan.banner.approved",
                defaultMessage:
                  "Your request for the {plan} plan was approved. Start it from your profile.{blocked, plural, =0 {} one { You have # blocked device: once the plan has started, remember to allow it.} other { You have # blocked devices: once the plan has started, remember to allow the ones you want.}}",
              },
              { plan: approved.plan_name, blocked },
            )
          : formatMessage(
              {
                id: "feature.plan.banner.active",
                defaultMessage:
                  "Your {plan} plan is active. {blocked, plural, one {You have # blocked device, which stays blocked until you allow it.} other {You have # blocked devices, which stay blocked until you allow them.}}",
              },
              { plan: active?.plan.name, blocked },
            )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="xs" onClick={() => dismiss(notice)}>
          {formatMessage({ id: "feature.plan.banner.dismiss", defaultMessage: "Dismiss" })}
        </Button>
        {approved ? (
          <RouterButtonLink to={routes.profile} search={{ tab: "plan" }} size="xs">
            {formatMessage({ id: "feature.plan.banner.openProfile", defaultMessage: "Open profile" })}
          </RouterButtonLink>
        ) : (
          <RouterButtonLink to={routes.devices} search={BLOCKED_DEVICES} size="xs">
            {formatMessage({ id: "feature.plan.banner.reviewDevices", defaultMessage: "Review devices" })}
          </RouterButtonLink>
        )}
      </div>
    </NoticeBar>
  );
}
