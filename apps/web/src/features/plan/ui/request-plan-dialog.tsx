import { PlanRequestCreate } from "@mtt/contracts";
import type { OwnerPlan, Plan } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement, RefObject } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { CUSTOM, PLAN_MONTHS_MAX, PLAN_MONTHS_MIN, planEndFrom } from "../model";
import { planRepository } from "../repository";
import { PlanChanges } from "./plan-changes";

const DEFAULT_MONTHS = "12";

export type RequestPlanDialogProps = {
  plan: Plan;
  current: OwnerPlan;
  /** Takes the focus once the request is sent, as the button that opened the dialog is gone by then. */
  sentFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** What would change, for how long and what for: the request for a plan already chosen. */
export function RequestPlanDialog({ plan, current, sentFocusRef, onClose }: RequestPlanDialogProps): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const [months, setMonths] = useState(DEFAULT_MONTHS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...planRepository.request(),
    onSuccess: onClose,
    onError: (error) => setErrors(readApiError(error).fields),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = PlanRequestCreate.safeParse({
      plan: plan.code,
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

  const wanted = Number(months);
  const validMonths = Number.isInteger(wanted) && wanted >= PLAN_MONTHS_MIN && wanted <= PLAN_MONTHS_MAX;

  return (
    <Modal
      title={formatMessage(
        { id: "feature.plan.request.title", defaultMessage: "Request the {plan} plan" },
        { plan: plan.name },
      )}
      description={formatMessage({
        id: "feature.plan.request.description",
        defaultMessage: "A superuser reviews it and you get an email with the decision. Nothing changes until then.",
      })}
      finalFocus={create.isSuccess ? sentFocusRef : undefined}
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        {/* Custom has no limits to compare: they are what the request settles. */}
        {plan.code === CUSTOM ? null : <PlanChanges plan={plan} current={current} />}
        <FieldGroup>
          <FormField
            id="plan-request-months"
            label={formatMessage({ id: "feature.plan.panel.months", defaultMessage: "Months" })}
            hint={
              validMonths
                ? formatMessage(
                    {
                      id: "feature.plan.request.monthsUntil",
                      defaultMessage:
                        "They count from when you start the plan. Started today, it would end on {endsOn}.",
                    },
                    { endsOn: formatDate(planEndFrom(new Date(), wanted), { dateStyle: "long" }) },
                  )
                : formatMessage(
                    {
                      id: "feature.plan.panel.monthsHint",
                      defaultMessage: "From {min} to {max}. They count from when you start the plan, not from now.",
                    },
                    { min: PLAN_MONTHS_MIN, max: PLAN_MONTHS_MAX },
                  )
            }
            error={errors.months}
          >
            <Input
              id="plan-request-months"
              name="months"
              inputMode="numeric"
              autoComplete="off"
              value={months}
              onChange={(event) => setMonths(event.target.value)}
              aria-invalid={errors.months ? true : undefined}
            />
          </FormField>
          <FormField
            id="plan-request-reason"
            label={formatMessage({
              id: "feature.plan.panel.reason",
              defaultMessage: "What do you need the plan for?",
            })}
            hint={
              plan.code === CUSTOM
                ? formatMessage({
                    id: "feature.plan.request.customHint",
                    defaultMessage:
                      "Say how many meshes, devices, sources and sinks you need. Only superusers see it. Billing is arranged with the cooperative.",
                  })
                : formatMessage({
                    id: "feature.plan.panel.reasonHint",
                    defaultMessage:
                      "Only superusers see it. Billing, if the plan has a price, is arranged with the cooperative.",
                  })
            }
            error={errors.reason}
          >
            <Textarea id="plan-request-reason" name="reason" required maxLength={2000} />
          </FormField>
        </FieldGroup>
        {create.error && !errors.reason && !errors.months ? (
          <ErrorCopy>
            {readApiError(create.error).status === 429
              ? formatMessage({
                  id: "feature.plan.panel.throttled",
                  defaultMessage: "Too many requests today. Try again tomorrow.",
                })
              : (errors.plan ??
                formLevelMessage(create.error) ??
                formatMessage({
                  id: "feature.plan.panel.error",
                  defaultMessage: "The request was not sent. Try again.",
                }))}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.plan.request.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={create.isPending}>
            {create.isPending
              ? formatMessage({ id: "feature.plan.panel.sending", defaultMessage: "Sending request" })
              : formatMessage({ id: "feature.plan.panel.submit", defaultMessage: "Request plan" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
