import { OwnerUpdate } from "@mtt/contracts";
import type { OwnerRead } from "@mtt/contracts";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@mtt/ui/vendor/shadcn/field";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormNumber } from "@/components/form/form-number";
import { StatusCopy } from "@/components/status-copy";
import { isOperator } from "@/features/auth/principal";
import { authRepository } from "@/features/auth/repository";
import { SaveButton } from "@/features/auth/ui/save-button";
import { readApiError } from "@/lib/api-errors";
import { formActionsClass } from "@/lib/dialog-actions";
import { settingRowsClass } from "@/lib/setting-rows";

const SECONDS_PER_HOUR = 3600;
const MAX_ALARM_COOLDOWN_HOURS = 720; // matches the backend's 30-day (2592000s) cap

function secondsToHours(seconds: number | null | undefined): number | undefined {
  if (seconds == null) {
    return undefined;
  }
  return Math.round((seconds / SECONDS_PER_HOUR) * 100) / 100;
}

export function NotificationsPanel({ me }: { me: OwnerRead }): ReactElement {
  const { formatMessage } = useIntl();
  const operator = isOperator(me);
  const [error, setError] = useState<string | null>(null);
  const update = useMutation({
    ...authRepository.update(),
    onSuccess: () => {
      setError(null);
    },
    onError: (failure) => {
      setError(Object.values(readApiError(failure).fields)[0] ?? null);
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = String(form.get("alarm_cooldown_hours") ?? "").trim();
    const seconds = raw === "" ? null : Math.round(Number(raw) * SECONDS_PER_HOUR);
    const parsed = OwnerUpdate.safeParse({
      alarm_email_cooldown_seconds: seconds,
      status_alerts_enabled: form.get("status_alerts_enabled") === "on",
      ...(operator ? { source_rate_alerts_enabled: form.get("source_rate_alerts_enabled") === "on" } : {}),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setError(null);
    update.mutate({ data: parsed.data });
  }

  return (
    <Frame className="shadow-card">
      <FrameHeader>
        <FrameTitle>
          <h2>{formatMessage({ id: "page.profile.notifications.title", defaultMessage: "Notifications" })}</h2>
        </FrameTitle>
        <FrameDescription className="wrap-anywhere">
          {formatMessage(
            { id: "page.profile.notifications.description", defaultMessage: "Sent to {email}" },
            { email: me.email },
          )}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="py-0">
        <form className={settingRowsClass} onSubmit={onSubmit}>
          {/* Every owner is told about devices outgrowing their mesh's protocol; only operators have sources and sinks. */}
          <FormCheckbox
            id="profile-status-alerts"
            name="status_alerts_enabled"
            defaultChecked={me.status_alerts_enabled}
            label={formatMessage({ id: "page.profile.statusAlerts.label", defaultMessage: "Send status alerts" })}
            hint={
              operator
                ? formatMessage({
                    id: "page.profile.statusAlerts.hint",
                    defaultMessage:
                      "Sent once when a source of yours disconnects, a sink in use has nobody connected, or a device runs a newer protocol than its mesh.",
                  })
                : formatMessage({
                    id: "page.profile.statusAlerts.protocolHint",
                    defaultMessage: "Sent once when a device runs a newer protocol than its mesh.",
                  })
            }
          />
          {operator ? (
            <FormCheckbox
              id="profile-source-rate-alerts"
              name="source_rate_alerts_enabled"
              defaultChecked={me.source_rate_alerts_enabled}
              label={formatMessage({
                id: "page.profile.sourceRateAlerts.label",
                defaultMessage: "Email me when a source is unusually busy",
              })}
              hint={formatMessage({
                id: "page.profile.sourceRateAlerts.hint",
                defaultMessage:
                  "Sent once when a source of yours sends more messages than normal. Administrators always get it.",
              })}
            />
          ) : null}
          <Field orientation="horizontal" className="gap-6">
            <FieldContent className="min-w-0">
              <FieldLabel htmlFor="profile-alarm-cooldown" className="text-body-regular text-text-primary">
                {formatMessage({ id: "page.profile.alarmCooldown", defaultMessage: "Alarm email cooldown (hours)" })}
              </FieldLabel>
              <FieldDescription className="text-caption-1-regular text-text-tertiary">
                {formatMessage({
                  id: "page.profile.alarmCooldownHint",
                  defaultMessage:
                    "Minimum time between alarm emails of a device. Critical and silence alarms don't wait. Leave empty for the server default.",
                })}
              </FieldDescription>
            </FieldContent>
            <div className="w-28 shrink-0">
              <FormNumber
                id="profile-alarm-cooldown"
                name="alarm_cooldown_hours"
                min={0}
                max={MAX_ALARM_COOLDOWN_HOURS}
                step="any"
                defaultValue={secondsToHours(me.alarm_email_cooldown_seconds)}
              />
            </div>
          </Field>
          <div className="flex flex-col gap-3">
            {error ? <StatusCopy>{error}</StatusCopy> : null}
            {update.error && !error ? (
              <StatusCopy>
                {formatMessage({
                  id: "page.profile.error",
                  defaultMessage: "The profile was not saved. Check the fields and try again.",
                })}
              </StatusCopy>
            ) : null}
            <div className={formActionsClass}>
              <SaveButton
                label={formatMessage({ id: "page.profile.notifications.save", defaultMessage: "Save notifications" })}
                pending={update.isPending}
                saved={update.isSuccess}
                savedKey={update.submittedAt}
              />
            </div>
          </div>
        </form>
      </FramePanel>
    </Frame>
  );
}
