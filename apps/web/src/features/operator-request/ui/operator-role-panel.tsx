import { OperatorRequestCreate } from "@mtt/contracts";
import { OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { RouterButtonLink } from "@/components/router-button-link";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { authRepository } from "@/features/auth/repository";
import { useMe } from "@/features/auth/use-me";
import { canRequestOperator } from "@/features/operator-request/model";
import { operatorRequestRepository } from "@/features/operator-request/repository";
import { OperatorRequestStatusLabel } from "@/features/operator-request/ui/operator-request-status-label";
import { useFormatters } from "@/hooks/use-formatters";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { routes } from "@/router";

/**
 * The profile's "Operator role" panel: operators get a way to their sources,
 * members ask for the role and follow their request. Staff see nothing.
 */
export function OperatorRolePanel(): ReactElement | null {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const queryClient = useQueryClient();
  const { me, isOperator } = useMe();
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
      void queryClient.invalidateQueries({ queryKey: authRepository.meKey() });
    }
  }, [approved, isOperator, queryClient]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...operatorRequestRepository.create(),
    onSuccess: async () => {
      setErrors({});
      await queryClient.invalidateQueries({ queryKey: operatorRequestRepository.mineKey() });
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });

  if (!me || (!isOperator && !canRequest)) {
    return null;
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = OperatorRequestCreate.safeParse({ reason: String(form.get("reason") ?? "").trim() });
    if (!parsed.success || parsed.data.reason === "") {
      setErrors(
        parsed.success
          ? {
              reason: formatMessage({
                id: "feature.operatorRequest.panel.reasonRequired",
                defaultMessage: "Say why you need the operator role.",
              }),
            }
          : issueErrors(parsed.error.issues),
      );
      return;
    }
    setErrors({});
    create.mutate({ data: parsed.data });
  }

  const request = mine.data;
  const neverAsked = mine.data === null;
  const canAskAgain = neverAsked || request?.status === OperatorRequestStatus.Rejected;
  const createStatus = create.error ? readApiError(create.error).status : undefined;

  return (
    <Frame className="shadow-card">
      <FrameHeader>
        <FrameTitle>
          {formatMessage({ id: "feature.operatorRequest.panel.title", defaultMessage: "Operator role" })}
        </FrameTitle>
        <FrameDescription>
          {isOperator
            ? formatMessage({
                id: "feature.operatorRequest.panel.operatorDescription",
                defaultMessage:
                  "You are currently an operator. An operator can bridge MQTT data into Mesh Things, forward it, and store data on the Parquet S3 archive.",
              })
            : formatMessage({
                id: "feature.operatorRequest.panel.memberDescription",
                defaultMessage:
                  "Operators can bridge other MQTT brokers into this platform as sources. A superuser reviews each request.",
              })}
        </FrameDescription>
      </FrameHeader>
      <FramePanel>
        {isOperator ? (
          <RouterButtonLink to={routes.sources} size="small" variant="secondary">
            {formatMessage({ id: "feature.operatorRequest.panel.openSources", defaultMessage: "Open sources" })}
          </RouterButtonLink>
        ) : mine.isPending ? (
          <SkeletonRows />
        ) : (
          <div className="flex flex-col gap-5">
            {request ? (
              <div className="flex flex-col gap-2">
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
                      defaultMessage: "A superuser will review it. You'll get an email with the decision.",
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
                  defaultMessage: "Your request didn't load. Try again.",
                })}
              </StatusCopy>
            ) : null}
            {canAskAgain ? (
              <form className="flex flex-col gap-5" onSubmit={onSubmit}>
                <FieldGroup>
                  <FormField
                    id="operator-request-reason"
                    label={formatMessage({
                      id: "feature.operatorRequest.panel.reason",
                      defaultMessage: "Explain why you want to be an operator.",
                    })}
                    hint={formatMessage({
                      id: "feature.operatorRequest.panel.reasonHint",
                      defaultMessage:
                        "Which broker and channel you want to bridge, and for which community. This will only be shown to superusers.",
                    })}
                    error={errors.reason}
                  >
                    <Textarea id="operator-request-reason" name="reason" required maxLength={2000} />
                  </FormField>
                </FieldGroup>
                {create.error && !errors.reason ? (
                  <StatusCopy>
                    {createStatus === 429
                      ? formatMessage({
                          id: "feature.operatorRequest.panel.throttled",
                          defaultMessage: "Too many requests today. Try again tomorrow.",
                        })
                      : (formLevelMessage(create.error) ??
                        formatMessage({
                          id: "feature.operatorRequest.panel.error",
                          defaultMessage: "The request was not sent. Try again.",
                        }))}
                  </StatusCopy>
                ) : null}
                <div className={dialogActionsClass}>
                  <Button type="submit" size="small" disabled={create.isPending}>
                    {create.isPending
                      ? formatMessage({
                          id: "feature.operatorRequest.panel.sending",
                          defaultMessage: "Sending request",
                        })
                      : formatMessage({
                          id: "feature.operatorRequest.panel.submit",
                          defaultMessage: "Request operator role",
                        })}
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        )}
      </FramePanel>
    </Frame>
  );
}
