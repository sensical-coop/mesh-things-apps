import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { PixelCanvas } from "./pixel-canvas";
import { CO2, CO2_LIMIT, drawCo2 } from "./pixels";
import { LandingSection } from "./section";

// Sample readings of the last 24 hours. In all three cards, solid coral is what Mesh Things points out.
const CO2_HIGHEST = Math.max(...CO2);

/** What the sensor sends, and what is left after the correction. */
const OFFSET = 2.2;
const TEMPERATURES = [
  17.2, 16.4, 15.8, 15.1, 14.6, 14.1, 14.3, 15.6, 17.9, 20.2, 22.1, 23.8, 25.2, 26.4, 27.1, 27.3, 26.8, 25.9, 24.9,
  24.2, 23.6, 23.1, 22.7, 22.4,
];

/** One slot per half hour. */
const SLOTS = Array.from({ length: 48 }, (_, slot) => ({ slot, received: slot !== 29 && slot !== 30 }));
const RECEIVED = SLOTS.filter(({ received }) => received).length;

export function LandingReadings(): ReactElement {
  const { formatMessage, formatNumber, formatRelativeTime } = useIntl();
  const temperature = TEMPERATURES.at(-1) ?? 0;
  return (
    <LandingSection
      id={LANDING_SECTIONS.readings}
      band="inverse"
      parallax
      heading={<FormattedMessage id="page.home.readings.heading" defaultMessage="Trust your readings." />}
      lead={
        <FormattedMessage
          id="page.home.readings.lead"
          defaultMessage="Calibrate your sensors remotely, process raw readings with your own functions and get an alarm when something fails."
        />
      }
    >
      <ul className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Reading
          className="lg:row-span-2"
          name={formatMessage({ id: "page.home.readings.co2.name", defaultMessage: "CO₂ out of range" })}
          flag={formatMessage({ id: "page.home.readings.co2.flag", defaultMessage: "Alarm" })}
          value={formatNumber(CO2.at(-1) ?? 0)}
          unit="ppm"
          text={formatMessage(
            {
              id: "page.home.readings.co2.text",
              defaultMessage: "Over the limit of {limit} ppm you set. The alarm reaches you by email.",
            },
            { limit: formatNumber(CO2_LIMIT) },
          )}
        >
          <div className="relative min-h-55 flex-1">
            <PixelCanvas
              draw={drawCo2}
              label={formatMessage(
                {
                  id: "page.home.readings.co2.chartLabel",
                  defaultMessage:
                    "Sample chart of 24 hourly CO₂ readings, from {lowest} to {highest} ppm. The last {count} are over the limit.",
                },
                {
                  lowest: formatNumber(Math.min(...CO2)),
                  highest: formatNumber(CO2_HIGHEST),
                  count: CO2.filter((value) => value > CO2_LIMIT).length,
                },
              )}
              className="absolute inset-0 size-full"
            />
            <p
              className="landing-note absolute inset-x-0 bottom-(--limit) border-b border-dashed border-text-secondary pb-1 text-text-secondary"
              style={{ "--limit": `${(CO2_LIMIT / CO2_HIGHEST) * 100}%` }}
            >
              {formatMessage(
                { id: "page.home.readings.co2.limit", defaultMessage: "Limit: {limit} ppm" },
                { limit: formatNumber(CO2_LIMIT) },
              )}
            </p>
          </div>
          <p className="landing-note mt-3 flex justify-between text-text-secondary">
            <span>{formatRelativeTime(-24, "hour")}</span>
            <span>{formatRelativeTime(0, "second", { numeric: "auto" })}</span>
          </p>
        </Reading>
        <Reading
          name={formatMessage({ id: "page.home.readings.temperature.name", defaultMessage: "Calibrated temperature" })}
          value={formatNumber(temperature)}
          unit="°C"
          text={formatMessage(
            {
              id: "page.home.readings.temperature.text",
              defaultMessage: "The sensor reads {raw} °C. You correct it remotely.",
            },
            { raw: formatNumber(temperature + OFFSET) },
          )}
        >
          <CalibrationChart />
          <p className="landing-note mt-3 flex gap-5 text-text-secondary">
            <span className="flex items-center gap-2">
              <span aria-hidden className="w-5 border-t-2 border-dashed border-text-secondary" />
              {formatMessage({ id: "page.home.readings.temperature.raw", defaultMessage: "Sensor" })}
            </span>
            <span className="flex items-center gap-2">
              <span aria-hidden className="w-5 border-t-2 border-accent-500" />
              {formatMessage({ id: "page.home.readings.temperature.corrected", defaultMessage: "Corrected" })}
            </span>
          </p>
        </Reading>
        <Reading
          name={formatMessage({ id: "page.home.readings.received.name", defaultMessage: "Readings received" })}
          value={formatNumber(Math.round((RECEIVED / SLOTS.length) * 100))}
          unit="%"
          text={formatMessage(
            {
              id: "page.home.readings.received.text",
              defaultMessage: "{received} of the {expected} expected in 24 hours. One hour is missing.",
            },
            { received: RECEIVED, expected: SLOTS.length },
          )}
        >
          <div aria-hidden className="grid grid-cols-24 gap-1">
            {SLOTS.map(({ slot, received }) => (
              <span
                key={slot}
                className={cx("aspect-square", received ? "bg-accent-500/40" : "border-2 border-accent-500")}
              />
            ))}
          </div>
        </Reading>
      </ul>
      <p className="landing-note mt-5 text-text-secondary">
        {formatMessage(
          { id: "page.home.readings.sample", defaultMessage: "Sample data: {device}, {seen}" },
          { device: "valencia-12", seen: formatRelativeTime(-2, "minute") },
        )}
      </p>
    </LandingSection>
  );
}

type ReadingProps = {
  name: string;
  /** Marks a reading that needs attention. */
  flag?: string;
  value: string;
  unit: string;
  /** What the value means. */
  text: string;
  className?: string;
  children: ReactNode;
};

function Reading({ name, flag, value, unit, text, className, children }: ReadingProps): ReactElement {
  return (
    <li className={cx("landing-plate landing-plate-padding flex min-w-0 flex-col", className)}>
      <div className="flex min-h-7 items-center justify-between gap-4">
        <h3 className="landing-label">{name}</h3>
        {flag ? <span className="landing-chip">{flag}</span> : null}
      </div>
      <p className="landing-figure mt-4">
        {value}
        <span className="landing-figure-unit">{unit}</span>
      </p>
      <p className="landing-text mt-3 mb-6 text-text-secondary">{text}</p>
      <div className="mt-auto flex flex-1 flex-col justify-end">{children}</div>
    </li>
  );
}

/** The sensor's line, dashed, over the corrected one, with the correction between them. */
function CalibrationChart(): ReactElement {
  const lowest = Math.min(...TEMPERATURES);
  const range = Math.max(...TEMPERATURES) + OFFSET - lowest;
  const line = (offset: number) =>
    TEMPERATURES.map((value, hour) => `${hour},${46 - ((value + offset - lowest) / range) * 44}`);
  const raw = line(OFFSET);
  const corrected = line(0);
  return (
    <svg
      viewBox={`0 0 ${TEMPERATURES.length - 1} 48`}
      preserveAspectRatio="none"
      aria-hidden
      className="block h-20 w-full fill-none stroke-2"
    >
      <polygon points={[...raw, ...[...corrected].reverse()].join(" ")} className="fill-accent-500/25 stroke-none" />
      <polyline
        points={raw.join(" ")}
        strokeDasharray="4 4"
        vectorEffect="non-scaling-stroke"
        className="stroke-text-secondary"
      />
      <polyline points={corrected.join(" ")} vectorEffect="non-scaling-stroke" className="stroke-accent-500" />
    </svg>
  );
}
