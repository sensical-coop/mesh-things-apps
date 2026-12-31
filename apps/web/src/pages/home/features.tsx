import type { ReactElement } from "react";
import { defineMessages, FormattedMessage } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { ConsoleShot } from "./console-shot";
import { LandingMap } from "./map";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";

const messages = defineMessages({
  sourcesTitle: { id: "page.home.features.sources.title", defaultMessage: "Connect your own broker" },
  sourcesText: {
    id: "page.home.features.sources.text",
    defaultMessage: "Receive traffic from your own MQTT broker and avoid changing your fleet.",
  },
  processTitle: { id: "page.home.features.process.title", defaultMessage: "Process your data" },
  processText: {
    id: "page.home.features.process.text",
    defaultMessage: "Process and correct raw readings with custom defined functions and algorithms.",
  },
  sinksTitle: { id: "page.home.features.sinks.title", defaultMessage: "Publish to your sinks" },
  sinksText: {
    id: "page.home.features.sinks.text",
    defaultMessage: "Privately share real-time data from your mesh over MQTT.",
  },
  archiveTitle: { id: "page.home.features.archive.title", defaultMessage: "Long-term S3 archive" },
  archiveText: {
    id: "page.home.features.archive.text",
    defaultMessage: "Store a long-term copy of your readings as Parquet files to avoid REST API delays.",
  },
});

/** In the order the data travels. */
const flow = [
  { title: messages.sourcesTitle, text: messages.sourcesText },
  { title: messages.processTitle, text: messages.processText },
  { title: messages.sinksTitle, text: messages.sinksText },
  { title: messages.archiveTitle, text: messages.archiveText },
];

export function LandingFeatures(): ReactElement {
  return (
    <LandingSection
      id={LANDING_SECTIONS.features}
      className="landing-section-end"
      heading={
        <FormattedMessage
          id="page.home.map.heading"
          defaultMessage="Decode, process and forward data where you need it."
        />
      }
    >
      <LandingMap />
      <div className="landing-block">
        <LandingPoints points={flow} wide />
      </div>
      <div className="landing-block">
        <ConsoleShot />
      </div>
    </LandingSection>
  );
}
