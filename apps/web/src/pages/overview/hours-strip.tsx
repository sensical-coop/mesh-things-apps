import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** The last day of a mesh, an hour a bar: short and coral where no gateway heard anything, a bare line where it isn't known. */
export function HoursStrip({ hours }: { hours: Array<boolean | null> }): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <div className="flex flex-col gap-1">
      {/* The line below says it in words. */}
      <div aria-hidden className="flex h-6 items-end gap-0.5">
        {hours.map((heard, hour) => (
          <span
            key={hour}
            className={
              heard
                ? "h-full flex-1 rounded-xs bg-text-tertiary/40"
                : heard === null
                  ? "h-px flex-1 bg-text-tertiary/40"
                  : "h-2 flex-1 rounded-xs bg-accent-500"
            }
          />
        ))}
      </div>
      <p className="text-caption-1-regular text-text-secondary">
        {formatMessage(
          {
            id: "page.overview.hours",
            defaultMessage:
              "{silent, plural, =0 {Signal over the last 24 hours} other {# of the last 24 hours without signal}}",
          },
          { silent: hours.filter((heard) => heard === false).length },
        )}
      </p>
    </div>
  );
}
