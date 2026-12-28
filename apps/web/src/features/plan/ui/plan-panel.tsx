import { PlanRequestCreate } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@mtt/ui/vendor/shadcn/select";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { FormField } from "@/components/form/form-field";
import { LoadError } from "@/components/load-error";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { canRequestPlan } from "@/features/auth/principal";
import { useMe } from "@/features/auth/use-me";
import {
  PLAN_LIMITS,
  PLAN_MONTHS_MAX,
  PLAN_MONTHS_MIN,
  PlanRequestStage,
  canAskForPlan,
  isOverLimit,
  planRequestStage,
  requestablePlans,
} from "@/features/plan/model";
import { useMyPlanQuery, useMyPlanRequestQuery } from "@/features/plan/queries";
import { planRepository } from "@/features/plan/repository";
import { PlanRequestStatusLabel } from "@/features/plan/ui/plan-request-status-label";
import { StartPlanDialog } from "@/features/plan/ui/start-plan-dialog";
import { useFormatters } from "@/hooks/use-formatters";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { formActionsClass } from "@/lib/dialog-actions";

/**
 * The profile's "Plan" panel: the account's plan and what it uses, a request for another plan
 * for some months, and, once a superuser approves it, the button that starts it.
 */
export function PlanPanel(): ReactElement | null {
  const { formatMessage, formatDate } = useIntl();
  const { formatWhen } = useFormatters();
  const { me } = useMe();
  const canRequest = canRequestPlan(me);
  const plan = useMyPlanQuery();
  // Nothing else is shown while the instance limits nobody.
  const limited = plan.data?.limits_enabled === true;
  const plans = useQuery({ ...planRepository.list(), enabled: limited });
  const mine = useMyPlanRequestQuery();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<string>("");
  const [startingId, setStartingId] = useState<string | null>(null);
  const create = useMutation({
    ...planRepository.request(),
    onSuccess: () => setErrors({}),
    onError: (error) => setErrors(readApiError(error).fields),
  });

  // A superuser is never limited, so there is no plan to show or ask for.
  if (!me || !canRequest) {
    return null;
  }
  const title = <h2>{formatMessage({ id: "feature.plan.panel.title", defaultMessage: "Plan" })}</h2>;
  if (!plan.data && plan.isError) {
    return (
      <Frame id="plan" className="scroll-mt-20 shadow-card">
        <FrameHeader>
          <FrameTitle>{title}</FrameTitle>
        </FrameHeader>
        <FramePanel>
          <LoadError query={plan}>
            {formatMessage({ id: "feature.plan.panel.planError", defaultMessage: "Your plan didn't load." })}
          </LoadError>
        </FramePanel>
      </Frame>
    );
  }
  if (!plan.data || !limited) {
    return null;
  }

  const limitLabels: Record<(typeof PLAN_LIMITS)[number], string> = {
    meshes: formatMessage({ id: "feature.plan.panel.meshes", defaultMessage: "Meshes" }),
    active_devices: formatMessage({ id: "feature.plan.panel.activeDevices", defaultMessage: "Active devices" }),
    sources: formatMessage({ id: "feature.plan.panel.sources", defaultMessage: "Sources" }),
    sinks: formatMessage({ id: "feature.plan.panel.sinks", defaultMessage: "Sinks" }),
  };
  const usageText = (kind: (typeof PLAN_LIMITS)[number]): string => {
    const values = { used: plan.data.usage[kind], limit: plan.data.limits[kind] };
    if (values.limit === null) {
      return formatMessage(
        { id: "feature.plan.panel.usageUnlimited", defaultMessage: "{used} of unlimited" },
        { used: values.used },
      );
    }
    return isOverLimit(plan.data, kind)
      ? formatMessage(
          { id: "feature.plan.panel.usageOver", defaultMessage: "{used}, over the limit of {limit}" },
          values,
        )
      : formatMessage({ id: "feature.plan.panel.usage", defaultMessage: "{used} of {limit}" }, values);
  };
  const ended = plan.data.ended_plan;
  const deletion = plan.data.readings_deletion;
  const options = requestablePlans(plans.data ?? [], plan.data);
  const request = mine.data;
  const stage = request ? planRequestStage(request) : null;
  // The API starts whichever approval is waiting, so the dialog closes once that is no longer the one it shows.
  const starting = request && stage === PlanRequestStage.ReadyToStart && request.id === startingId ? request : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = PlanRequestCreate.safeParse({
      plan: chosen,
      months: Number(form.get("months")),
      reason: String(form.get("reason") ?? "").trim(),
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    create.mutate({ data: parsed.data });
  }

  const createStatus = create.error ? readApiError(create.error).status : undefined;

  return (
    <Frame id="plan" className="scroll-mt-20 shadow-card">
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
        <FrameDescription>
          {plan.data.ends_at
            ? formatMessage(
                {
                  id: "feature.plan.panel.endsOn",
                  defaultMessage: "You're on the {plan} plan until {endsOn}. Your account then returns to Free.",
                },
                { plan: plan.data.plan.name, endsOn: formatDate(plan.data.ends_at, { dateStyle: "long" }) },
              )
            : formatMessage(
                { id: "feature.plan.panel.current", defaultMessage: "You're on the {plan} plan." },
                { plan: plan.data.plan.name },
              )}
          {ended
            ? ` ${formatMessage(
                { id: "feature.plan.panel.ended", defaultMessage: "Your {plan} plan ended on {endedOn}." },
                { plan: ended.name, endedOn: formatDate(ended.ended_at, { dateStyle: "long" }) },
              )}`
            : null}
        </FrameDescription>
      </FrameHeader>
      <FramePanel>
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-body-regular">
            {PLAN_LIMITS.map((kind) => (
              <div key={kind} className="flex justify-between gap-3">
                <dt className="text-text-secondary">{limitLabels[kind]}</dt>
                <dd className="text-text-primary tabular-nums">{usageText(kind)}</dd>
              </div>
            ))}
          </dl>
          {PLAN_LIMITS.some((kind) => isOverLimit(plan.data, kind)) ? (
            <StatusCopy>
              {formatMessage({
                id: "feature.plan.panel.overLimit",
                defaultMessage:
                  "You have more than your plan includes. What you have keeps working, but you can't add more until you're back within the limit or start a higher plan.",
              })}
            </StatusCopy>
          ) : null}
          {deletion ? (
            <StatusCopy>
              {formatMessage(
                {
                  id: "feature.plan.panel.readingsDeletion",
                  defaultMessage:
                    "Your plan keeps readings for less time. Those from before {until} will be deleted on {date}, unless you start a plan that keeps them before then.",
                },
                {
                  until: formatDate(deletion.data_until, { dateStyle: "long" }),
                  date: formatDate(deletion.delete_after, { dateStyle: "long" }),
                },
              )}
            </StatusCopy>
          ) : null}
          {mine.isPending ? <SkeletonRows /> : null}
          {request ? (
            <div className="flex flex-col gap-2">
              <p className="flex flex-wrap items-center gap-2 text-body-regular text-text-primary">
                {formatMessage(
                  {
                    id: "feature.plan.panel.lastRequest",
                    defaultMessage:
                      "Your request for {plan}, {months, plural, one {# month} other {# months}}, from {when}",
                  },
                  { plan: request.plan_name, months: request.months, when: formatWhen(request.created_at) },
                )}
                <PlanRequestStatusLabel request={request} />
              </p>
              {stage === PlanRequestStage.Pending ? (
                <StatusCopy>
                  {formatMessage({
                    id: "feature.plan.panel.pending",
                    defaultMessage: "A superuser will review it. You'll get an email with the decision.",
                  })}
                </StatusCopy>
              ) : null}
              {request.decision_note ? (
                <StatusCopy>
                  {formatMessage(
                    { id: "feature.plan.panel.note", defaultMessage: "Note: {note}" },
                    { note: request.decision_note },
                  )}
                </StatusCopy>
              ) : null}
              {stage === PlanRequestStage.ReadyToStart ? (
                <div className="flex flex-col gap-3">
                  <StatusCopy>
                    {formatMessage({
                      id: "feature.plan.panel.readyToStart",
                      defaultMessage:
                        "Approved. Start it when you're ready: the months count from then, and it can't be paused.",
                    })}
                  </StatusCopy>
                  <div>
                    <Button type="button" size="xs" onClick={() => setStartingId(request.id)}>
                      {formatMessage({ id: "feature.plan.panel.start", defaultMessage: "Start" })}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {mine.error ? (
            <StatusCopy>
              {formatMessage({
                id: "feature.plan.panel.loadError",
                defaultMessage: "Your request didn't load. Try again.",
              })}
            </StatusCopy>
          ) : null}
          {canAskForPlan(request) && options.length > 0 ? (
            <form className="flex flex-col gap-5" onSubmit={onSubmit}>
              <FieldGroup>
                <FormField
                  id="plan-request-plan"
                  label={formatMessage({ id: "feature.plan.panel.plan", defaultMessage: "Plan" })}
                  error={errors.plan}
                >
                  <Select
                    items={options.map((option) => ({ value: option.code, label: option.name }))}
                    value={chosen}
                    onValueChange={(next) => typeof next === "string" && setChosen(next)}
                  >
                    <SelectTrigger id="plan-request-plan" size="sm" className="min-w-48">
                      <SelectValue
                        placeholder={formatMessage({
                          id: "feature.plan.panel.planPlaceholder",
                          defaultMessage: "Choose a plan",
                        })}
                      />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectGroup>
                        {options.map((option) => (
                          <SelectItem key={option.code} value={option.code}>
                            {option.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField
                  id="plan-request-months"
                  label={formatMessage({ id: "feature.plan.panel.months", defaultMessage: "Months" })}
                  hint={formatMessage(
                    {
                      id: "feature.plan.panel.monthsHint",
                      defaultMessage: "From {min} to {max}. They count from when you start the plan, not from now.",
                    },
                    { min: PLAN_MONTHS_MIN, max: PLAN_MONTHS_MAX },
                  )}
                  error={errors.months}
                >
                  <Input
                    id="plan-request-months"
                    name="months"
                    inputMode="numeric"
                    autoComplete="off"
                    defaultValue={12}
                    aria-invalid={errors.months ? true : undefined}
                  />
                </FormField>
                <FormField
                  id="plan-request-reason"
                  label={formatMessage({
                    id: "feature.plan.panel.reason",
                    defaultMessage: "What do you need the plan for?",
                  })}
                  hint={formatMessage({
                    id: "feature.plan.panel.reasonHint",
                    defaultMessage:
                      "Only superusers see it. Billing, if the plan has a price, is arranged with the cooperative.",
                  })}
                  error={errors.reason}
                >
                  <Textarea id="plan-request-reason" name="reason" required maxLength={2000} />
                </FormField>
              </FieldGroup>
              {create.error && !errors.reason && !errors.months && !errors.plan ? (
                <StatusCopy>
                  {createStatus === 429
                    ? formatMessage({
                        id: "feature.plan.panel.throttled",
                        defaultMessage: "Too many requests today. Try again tomorrow.",
                      })
                    : (formLevelMessage(create.error) ??
                      formatMessage({
                        id: "feature.plan.panel.error",
                        defaultMessage: "The request was not sent. Try again.",
                      }))}
                </StatusCopy>
              ) : null}
              <div className={formActionsClass}>
                <Button type="submit" size="xs" disabled={create.isPending}>
                  {create.isPending
                    ? formatMessage({ id: "feature.plan.panel.sending", defaultMessage: "Sending request" })
                    : formatMessage({ id: "feature.plan.panel.submit", defaultMessage: "Request plan" })}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </FramePanel>
      <DialogPresence>
        {starting ? <StartPlanDialog request={starting} onClose={() => setStartingId(null)} /> : null}
      </DialogPresence>
    </Frame>
  );
}
