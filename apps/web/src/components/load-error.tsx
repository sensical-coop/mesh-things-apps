import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiRefreshLine } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";

export type LoadErrorProps = {
  query: { data: unknown; isError: boolean; refetch: () => unknown };
  /** What didn't load, for when there is nothing to show. */
  children: ReactNode;
  className?: string;
};

/** Says a request failed and asks again on a click. Nothing while it hasn't failed. */
export function LoadError({ query, children, className }: LoadErrorProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!query.isError) {
    return null;
  }
  return (
    <div className={cx("flex flex-wrap items-center gap-3", className)}>
      <p className="text-body-regular text-text-error-primary" role="alert">
        {query.data === undefined
          ? children
          : formatMessage({
              id: "common.loadError.stale",
              defaultMessage: "Couldn't refresh. This is the last data received.",
            })}
      </p>
      <Button
        type="button"
        size="xs"
        variant="secondary"
        leadingIcon={RiRefreshLine}
        onClick={() => void query.refetch()}
      >
        {formatMessage({ id: "common.loadError.retry", defaultMessage: "Try again" })}
      </Button>
    </div>
  );
}
