import { EXPORT_FILE_HOURS, EXPORT_HISTORY_DAYS, EXPORT_MAX_DAYS } from "@mtt/domain/export/Export";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export function ExportLimits(): ReactElement {
  const { formatMessage } = useIntl();
  const items = [
    formatMessage(
      {
        id: "feature.export.limits.days",
        defaultMessage: "Up to {days} days per download.",
      },
      { days: EXPORT_MAX_DAYS },
    ),
    formatMessage({
      id: "feature.export.limits.oneAtATime",
      defaultMessage: "Downloads are prepared one at a time.",
    }),
    formatMessage(
      {
        id: "feature.export.limits.kept",
        defaultMessage:
          "We'll email you when it's ready. The file lasts {hours} hours, and you can request it again for {days} days.",
      },
      { hours: EXPORT_FILE_HOURS, days: EXPORT_HISTORY_DAYS },
    ),
  ];
  return (
    <section
      className="oa-squircle-inset flex gap-3 bg-background-secondary-default px-5 py-4"
      aria-label={formatMessage({ id: "feature.export.limits.title", defaultMessage: "Download limits" })}
    >
      <ul className="flex min-w-0 flex-col gap-1 text-caption-1-regular text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
