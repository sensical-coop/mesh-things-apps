import { RiBattery2Line, RiCloudLine, RiDropLine, RiTempColdLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { ConsoleShot } from "./console-shot";
import { PixelCanvas } from "./pixel-canvas";
import { drawTemperatures, TEMPERATURES } from "./pixels";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";
import { Sparkline } from "./sparkline";

const messages = defineMessages({
  trustTitle: { id: "page.home.readings.trust.title", defaultMessage: "Trust your readings" },
  trustText: {
    id: "page.home.readings.trust.text",
    defaultMessage: "Calibrate your sensors remotely, run real-time data quality checks and trigger alarms.",
  },
  useTitle: { id: "page.home.readings.use.title", defaultMessage: "Put your data to use" },
  useText: {
    id: "page.home.readings.use.text",
    defaultMessage: "Visualize your data, forward it or create your own tools with the REST API.",
  },
  keepUpTitle: { id: "page.home.readings.keepUp.title", defaultMessage: "Keep up with Meshtastic" },
  keepUpText: {
    id: "page.home.readings.keepUp.text",
    defaultMessage: "Meshtastic changes fast, and Mesh Things follows it for you. Let us take care of it.",
  },
  humidity: { id: "page.home.readings.humidity", defaultMessage: "Humidity" },
  co2: { id: "page.home.readings.co2", defaultMessage: "CO₂" },
  battery: { id: "page.home.readings.battery", defaultMessage: "Battery" },
});

const points = [
  { title: messages.trustTitle, text: messages.trustText },
  { title: messages.useTitle, text: messages.useText },
  { title: messages.keepUpTitle, text: messages.keepUpText },
];

// Sample readings: the last 24 hours of each channel.
const cards = [
  {
    name: messages.humidity,
    icon: RiDropLine,
    unit: "%",
    values: [58, 57, 59, 61, 60, 63, 66, 68, 67, 64, 61, 58, 55, 53, 52, 54, 57, 60, 62, 63, 64, 66, 65, 65],
  },
  {
    name: messages.co2,
    icon: RiCloudLine,
    unit: "ppm",
    values: [
      455, 450, 448, 452, 460, 480, 540, 610, 690, 720, 705, 660, 640, 668, 702, 731, 718, 690, 665, 640, 628, 619, 615,
      612,
    ],
  },
  {
    name: messages.battery,
    icon: RiBattery2Line,
    unit: "%",
    values: [79, 78, 77, 76, 75, 74, 74, 75, 77, 80, 83, 86, 89, 91, 92, 93, 93, 92, 91, 90, 89, 88, 88, 87],
  },
];

export function LandingReadings(): ReactElement {
  const { formatMessage, formatNumber, formatNumberToParts, formatRelativeTime } = useIntl();
  const latest = TEMPERATURES.at(-1) ?? 0;
  const seen = formatRelativeTime(-2, "minute");
  return (
    <LandingSection
      id={LANDING_SECTIONS.readings}
      band
      heading={
        <FormattedMessage
          id="page.home.readings.heading"
          defaultMessage="Turn your mesh into a professional data system."
        />
      }
    >
      <ConsoleShot />
      <div className="landing-block">
        <LandingPoints points={points} />
      </div>
      <div className="landing-block landing-plate landing-plate-padding">
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1.5">
          <h3 className="landing-label flex items-center gap-2.5">
            <RiTempColdLine aria-hidden className="size-6 shrink-0" />
            {formatMessage({ id: "page.home.readings.temperature", defaultMessage: "Temperature" })}
          </h3>
          <span className="landing-note text-text-secondary">
            {formatMessage(
              { id: "page.home.readings.sample", defaultMessage: "Sample data: {device}, {seen}" },
              { device: "valencia-12", seen },
            )}
          </span>
        </div>
        <p className="landing-figure-huge mt-7 sm:mt-11">
          <span>
            {formatNumberToParts(latest).map(({ type, value }) =>
              type === "decimal" ? (
                <span key={type} className="landing-decimal">
                  {value}
                </span>
              ) : (
                value
              ),
            )}
          </span>
          <span>{"°C"}</span>
        </p>
        <PixelCanvas
          draw={drawTemperatures}
          label={formatMessage(
            {
              id: "page.home.readings.chartLabel",
              defaultMessage:
                "Sample chart of 24 hourly temperatures, from {lowest} to {highest} degrees, ending at {latest}",
            },
            {
              lowest: formatNumber(Math.min(...TEMPERATURES)),
              highest: formatNumber(Math.max(...TEMPERATURES)),
              latest: formatNumber(latest),
            },
          )}
          className="landing-chart mt-7 w-full"
        />
      </div>
      <ul className="landing-columns mt-4 gap-4" style={{ "--column": "280px" }}>
        {cards.map(({ name, icon: Icon, unit, values }) => (
          <li key={name.id} className="landing-reading landing-plate min-w-0 p-5 lg:p-7">
            <h3 className="landing-label flex items-center gap-2.5">
              <Icon aria-hidden className="size-6 shrink-0" />
              {formatMessage(name)}
            </h3>
            <p className="landing-figure">
              {formatNumber(values.at(-1) ?? 0)}
              <span className="landing-figure-unit">{unit}</span>
            </p>
            <p className="landing-note mt-3 text-text-secondary">{seen}</p>
            <Sparkline values={values} className="mt-3 h-10 w-full sm:mt-5 sm:h-12" />
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
