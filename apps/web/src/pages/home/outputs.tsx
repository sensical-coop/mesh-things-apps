import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { ConsoleShot } from "./console-shot";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";

const messages = defineMessages({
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

const outputs = [
  { title: messages.processTitle, text: messages.processText },
  { title: messages.sinksTitle, text: messages.sinksText },
  { title: messages.archiveTitle, text: messages.archiveText },
];

export function LandingOutputs(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      heading={
        <FormattedMessage
          id="page.home.map.heading"
          defaultMessage="Decode, process and forward data where you need it."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.readings.use.text"
          defaultMessage="Visualize your data, forward it or create your own tools with the REST API."
        />
      }
    >
      <ConsoleShot />
      <div className="mt-4">
        <LandingPoints
          points={outputs.map(({ title, text }) => ({ title: formatMessage(title), text: formatMessage(text) }))}
        />
      </div>
    </LandingSection>
  );
}
