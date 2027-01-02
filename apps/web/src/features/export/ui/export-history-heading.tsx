import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export function ExportHistoryHeading(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <h2 className="border-t border-separator-border pt-6 text-body-medium text-text-primary">
      {formatMessage({ id: "feature.export.history.title", defaultMessage: "Downloads history" })}
    </h2>
  );
}
