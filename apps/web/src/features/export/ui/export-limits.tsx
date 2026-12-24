import { EXPORT_FILE_HOURS, EXPORT_HISTORY_DAYS, EXPORT_MAX_DAYS } from "@mtt/domain/export/Export";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** The limits every download form states up front, so a refusal is never a surprise. */
export function ExportLimits(): ReactElement {
  const { formatMessage } = useIntl();
  const items = [
    formatMessage(
      {
        id: "feature.export.limits.days",
        defaultMessage: "Up to {days} days per download. For longer periods, request several files.",
      },
      { days: EXPORT_MAX_DAYS },
    ),
    formatMessage({
      id: "feature.export.limits.oneAtATime",
      defaultMessage: "One download is prepared at a time. Request the next one once the current download is ready.",
    }),
    formatMessage(
      {
        id: "feature.export.limits.kept",
        defaultMessage:
          "Once you request the download, the file will be available for {hours} hours, and we email you when it's ready. Previous downloads stay listed for {days} days so you can request them again.",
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
