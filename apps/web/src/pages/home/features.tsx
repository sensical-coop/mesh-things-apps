import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { ConsoleShot } from "./console-shot";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";

const messages = defineMessages({
  sourcesTitle: { id: "page.home.features.sources.title", defaultMessage: "Connect your sources" },
  sourcesText: {
    id: "page.home.features.sources.text",
    defaultMessage: "Receive traffic from other MQTT brokers, and choose which broker each mesh gets its data from.",
  },
  processTitle: { id: "page.home.features.process.title", defaultMessage: "Process your data" },
  processText: {
    id: "page.home.features.process.text",
    defaultMessage:
      "Turn raw channels into calibrated readings and new values, and run the same process again over your stored history.",
  },
  sinksTitle: { id: "page.home.features.sinks.title", defaultMessage: "Publish to your sinks" },
  sinksText: {
    id: "page.home.features.sinks.text",
    defaultMessage:
      "Share a whole mesh or only some devices over MQTT, and each sink gets its own username and password.",
  },
  archiveTitle: { id: "page.home.features.archive.title", defaultMessage: "Keep an S3 archive" },
  archiveText: {
    id: "page.home.features.archive.text",
    defaultMessage:
      "Store a long-term copy of your readings as Parquet files, and download them or query them directly.",
  },
  alarmsTitle: { id: "page.home.features.alarms.title", defaultMessage: "Trigger alarms" },
  alarmsText: {
    id: "page.home.features.alarms.text",
    defaultMessage: "We send you an email when a channel leaves its valid range or a device goes silent.",
  },
  accessTitle: { id: "page.home.features.access.title", defaultMessage: "Access your data" },
  accessText: {
    id: "page.home.features.access.text",
    defaultMessage: "Your data is available through the REST API and as CSV files.",
  },
  controlTitle: { id: "page.home.features.control.title", defaultMessage: "Control what you store" },
  controlText: {
    id: "page.home.features.control.text",
    defaultMessage: "Block a gateway, turn off a node or keep its location private.",
  },
});

/** In the order the data travels. */
const flow = [
  { title: messages.sourcesTitle, text: messages.sourcesText },
  { title: messages.processTitle, text: messages.processText },
  { title: messages.sinksTitle, text: messages.sinksText },
  { title: messages.archiveTitle, text: messages.archiveText },
];

const features = [
  { title: messages.alarmsTitle, text: messages.alarmsText },
  { title: messages.accessTitle, text: messages.accessText },
  { title: messages.controlTitle, text: messages.controlText },
];

export function LandingFeatures(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      id={LANDING_SECTIONS.features}
      className="landing-section-end"
      heading={
        <FormattedMessage
          id="page.home.features.heading"
          defaultMessage="Bring your data in, process it and send it where you need it."
        />
      }
    >
      <LandingPoints points={flow} wide />
      <div className="landing-block">
        <ConsoleShot />
      </div>
      <ul className="landing-block landing-columns gap-x-14 gap-y-7 lg:gap-y-12" style={{ "--column": "300px" }}>
        {features.map(({ title, text }) => (
          <li key={title.id}>
            <h3 className="landing-h4">{formatMessage(title)}</h3>
            <p className="landing-text mt-3 max-w-90 text-text-secondary">{formatMessage(text)}</p>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
