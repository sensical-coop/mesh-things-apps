import { EXPORT_FILE_HOURS, EXPORT_HISTORY_DAYS, daysInRange, rangeProblem } from "@mtt/domain/export/Export";
import {
  RiFileTextLine,
  RiFolderLine,
  RiFolderZipLine,
  RiHistoryLine,
  RiMailLine,
  RiStackLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import type { ExportRange } from "@/features/export/ui/export-range-fields";

function Entry({
  icon: Icon,
  name,
  children,
}: {
  icon: RemixiconComponentType;
  name: string;
  children?: ReactNode;
}): ReactElement {
  return (
    <li className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5">
        <Icon aria-hidden className="size-4 shrink-0 text-foreground-icon-tertiary" />
        <span className="min-w-0 font-mono text-caption-1-regular break-all text-text-primary">{name}</span>
      </span>
      {children}
    </li>
  );
}

/** What a CSV download of these days holds, before asking for it, and what happens once it's asked for. */
export function CsvContents({ range }: { range: ExportRange }): ReactElement {
  const { formatMessage } = useIntl();
  const days = rangeProblem(range.start, range.stop) === null ? daysInRange(range.start, range.stop) : 0;
  const first = days ? range.start : formatMessage({ id: "feature.export.contents.day", defaultMessage: "YYYY-MM-DD" });
  const facts = [
    {
      icon: RiMailLine,
      text: formatMessage({
        id: "feature.export.contents.email",
        defaultMessage: "We email you when it's ready, so you can leave this page.",
      }),
    },
    {
      icon: RiHistoryLine,
      text: formatMessage(
        {
          id: "feature.export.contents.kept",
          defaultMessage: "The file is kept for {hours} hours. You can request it again for {days} days.",
        },
        { hours: EXPORT_FILE_HOURS, days: EXPORT_HISTORY_DAYS },
      ),
    },
    {
      icon: RiStackLine,
      text: formatMessage({
        id: "feature.export.contents.oneAtATime",
        defaultMessage: "One download is prepared at a time.",
      }),
    },
  ];

  return (
    <section
      aria-labelledby="csv-contents-title"
      className="flex min-w-0 flex-col gap-4 self-start rounded-xl border border-separator-border bg-background-primary-default p-4"
    >
      <h3 id="csv-contents-title" className="text-body-medium text-text-primary">
        {formatMessage({ id: "feature.export.contents.title", defaultMessage: "What you'll get" })}
      </h3>
      <ul>
        <Entry
          icon={RiFolderZipLine}
          name={formatMessage({ id: "feature.export.contents.zip", defaultMessage: "One zip file" })}
        >
          <ul className="ms-2 flex flex-col gap-1.5 border-s border-separator-border ps-3">
            <Entry icon={RiFolderLine} name={`${first}/`}>
              <ul className="ms-2 border-s border-separator-border ps-3">
                <Entry icon={RiFileTextLine} name="environment_metrics.csv" />
              </ul>
            </Entry>
            {days > 2 ? (
              <li className="ps-5.5 text-caption-1-regular text-text-secondary tabular-nums">
                {formatMessage(
                  {
                    id: "feature.export.contents.moreDays",
                    defaultMessage: "{count, plural, one {# more day} other {# more days}}",
                  },
                  { count: days - 2 },
                )}
              </li>
            ) : null}
            {days > 1 ? <Entry icon={RiFolderLine} name={`${range.stop}/`} /> : null}
            <Entry icon={RiFileTextLine} name="channels.csv" />
          </ul>
        </Entry>
      </ul>
      <p className="text-caption-1-regular text-text-secondary">
        {formatMessage({
          id: "feature.export.contents.description",
          defaultMessage:
            "A folder for each day with readings (UTC), with a CSV per kind of measurement. Each row is one device at one time. channels.csv gives the name and unit of every column.",
        })}
      </p>
      <ul className="flex flex-col gap-2 border-t border-separator-border pt-4 text-caption-1-regular text-text-secondary">
        {facts.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-1.5">
            <Icon aria-hidden className="size-4 shrink-0 text-foreground-icon-tertiary" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
