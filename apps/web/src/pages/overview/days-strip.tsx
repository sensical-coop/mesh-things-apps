import type { MeshUptimeResponse } from "@mtt/contracts";
import { DAY_MS } from "@mtt/domain/shared/duration";
import { cx } from "@mtt/ui/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/vendor/shadcn/tooltip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** How many days the API's uptime report covers. */
export const UPTIME_DAYS = 90;

export function DaysStrip({ uptime }: { uptime: MeshUptimeResponse }): ReactElement {
  const { formatMessage, formatDate, formatNumber } = useIntl();
  // The API leaves out the days it knows nothing of, and its days are UTC.
  const known = new Map(uptime.days.map((day) => [Date.parse(day.date), day]));
  const today = Math.floor(Date.parse(uptime.generated_at) / DAY_MS) * DAY_MS;
  const bars = Array.from({ length: UPTIME_DAYS }, (_, index) => {
    const at = today - (UPTIME_DAYS - 1 - index) * DAY_MS;
    return { at, day: known.get(at) };
  });
  const heard = uptime.days.reduce((total, day) => total + day.hours_heard, 0);
  const hours = uptime.days.reduce((total, day) => total + day.hours, 0);

  return (
    <div className="flex flex-col gap-1">
      {/* The line below sums it up in words. */}
      <div aria-hidden className="flex h-10 gap-px @md/page:gap-0.5">
        {bars.map(({ at, day }) => (
          <Tooltip key={at}>
            <TooltipTrigger
              render={
                <span
                  className={cx(
                    "flex-1 rounded-xs hover:opacity-70",
                    !day
                      ? "bg-separator-border"
                      : day.hours_heard === 0
                        ? "bg-accent-500"
                        : day.hours_heard < day.hours
                          ? "bg-status-orange-fill"
                          : "bg-status-lime-fill/50",
                  )}
                />
              }
            />
            <TooltipContent>
              {formatDate(at, { day: "numeric", month: "short", timeZone: "UTC" })} ·{" "}
              {day
                ? formatMessage(
                    {
                      id: "page.overview.day.heard",
                      defaultMessage: "{heard, number} of {hours, plural, one {# hour} other {# hours}} with signal",
                    },
                    { heard: day.hours_heard, hours: day.hours },
                  )
                : formatMessage({ id: "page.overview.day.unknown", defaultMessage: "No data" })}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <p className="flex items-center gap-2 text-caption-1-regular text-text-secondary tabular-nums">
        {formatMessage({ id: "page.overview.strip.from", defaultMessage: "{days} days ago" }, { days: UPTIME_DAYS })}
        <span aria-hidden className="h-px flex-1 bg-separator-border" />
        {formatMessage(
          { id: "page.overview.strip.signal", defaultMessage: "{ratio} with signal" },
          // Rounded down: 100% is only for a mesh heard every hour.
          {
            ratio: formatNumber(Math.floor((heard * 1000) / hours) / 1000, {
              style: "percent",
              maximumFractionDigits: 1,
            }),
          },
        )}
        <span aria-hidden className="h-px flex-1 bg-separator-border" />
        {formatMessage({ id: "page.overview.strip.to", defaultMessage: "Today" })}
      </p>
    </div>
  );
}
