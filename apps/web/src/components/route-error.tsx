import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiArrowLeftLine, RiErrorWarningLine, RiRefreshLine } from "@remixicon/react";
import type { ErrorComponentProps } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PageNotice } from "@/components/page-notice";
import { RouterButtonLink } from "@/components/router-button-link";
import { routes } from "@/router";

/**
 * What a route shows when it throws while rendering: the rest of the console
 * keeps working, and the page can be retried without a full reload.
 */
export function RouteError({ error, reset }: ErrorComponentProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <PageNotice
      mark={<RiErrorWarningLine aria-hidden className="size-6" />}
      title={formatMessage({ id: "routeError.title", defaultMessage: "This page couldn't be shown" })}
      description={formatMessage({
        id: "routeError.description",
        defaultMessage: "Try again, or go back to your meshes.",
      })}
      detail={error instanceof Error ? error.message : undefined}
    >
      <Button size="xs" variant="primary" leadingIcon={RiRefreshLine} onClick={reset}>
        {formatMessage({ id: "routeError.retry", defaultMessage: "Try again" })}
      </Button>
      <RouterButtonLink to={routes.meshes} size="xs" variant="secondary" leadingIcon={RiArrowLeftLine}>
        {formatMessage({ id: "routeError.back", defaultMessage: "Back to meshes" })}
      </RouterButtonLink>
    </PageNotice>
  );
}
