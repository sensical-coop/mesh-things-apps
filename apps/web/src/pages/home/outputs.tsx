import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { ConsoleShot } from "./console-shot";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";

const messages = defineMessages({
  apiTitle: { id: "page.home.outputs.api.title", defaultMessage: "REST API" },
  apiText: {
    id: "page.home.outputs.api.text",
    defaultMessage: "Query and download your readings, or create your own tools.",
  },
  sinksTitle: { id: "page.home.outputs.sinks.title", defaultMessage: "Real-time MQTT" },
  sinksText: {
    id: "page.home.outputs.sinks.text",
    defaultMessage: "Privately share the data from your mesh as it arrives.",
  },
  archiveTitle: { id: "page.home.outputs.archive.title", defaultMessage: "Long-term S3 archive" },
  archiveText: {
    id: "page.home.outputs.archive.text",
    defaultMessage: "Keep a copy of your readings as Parquet files, with no REST API delays.",
  },
});

const outputs = [
  { title: messages.apiTitle, text: messages.apiText },
  { title: messages.sinksTitle, text: messages.sinksText },
  { title: messages.archiveTitle, text: messages.archiveText },
];

export function LandingOutputs(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      heading={<FormattedMessage id="page.home.outputs.heading" defaultMessage="Put your data to use." />}
      lead={
        <FormattedMessage
          id="page.home.outputs.lead"
          defaultMessage="See your readings in the console, or take them wherever you need them."
        />
      }
    >
      <ConsoleShot />
      <div className="landing-block">
        <LandingPoints
          points={outputs.map(({ title, text }) => ({ title: formatMessage(title), text: formatMessage(text) }))}
        />
      </div>
    </LandingSection>
  );
}
