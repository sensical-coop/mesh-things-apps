import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { ConsoleShot } from "./console-shot";
import { LandingSection } from "./section";

const messages = defineMessages({
  publishersTitle: { id: "page.home.features.publishers.title", defaultMessage: "Choose the data publishers" },
  publishersText: {
    id: "page.home.features.publishers.text",
    defaultMessage: "When you block a gateway, Mesh Things stops storing its traffic.",
  },
  nodesTitle: { id: "page.home.features.nodes.title", defaultMessage: "Control your nodes" },
  nodesText: {
    id: "page.home.features.nodes.text",
    defaultMessage: "Turn data ingestion on or off for each node.",
  },
  locationTitle: { id: "page.home.features.location.title", defaultMessage: "Decide about location" },
  locationText: {
    id: "page.home.features.location.text",
    defaultMessage: "Choose whether to store the location of your nodes or keep it private.",
  },
  processTitle: { id: "page.home.features.process.title", defaultMessage: "Process your data" },
  processText: {
    id: "page.home.features.process.text",
    defaultMessage: "Attach post-processing to a device when its raw channels need an algorithm.",
  },
  alarmsTitle: { id: "page.home.features.alarms.title", defaultMessage: "Trigger alarms" },
  alarmsText: {
    id: "page.home.features.alarms.text",
    defaultMessage: "We send you an email when a channel leaves its valid range or a device goes silent.",
  },
  accessTitle: { id: "page.home.features.access.title", defaultMessage: "Access your data" },
  accessText: {
    id: "page.home.features.access.text",
    defaultMessage: "Your data is available through the REST API and in S3 bucket storage.",
  },
});

const features = [
  { title: messages.publishersTitle, text: messages.publishersText },
  { title: messages.nodesTitle, text: messages.nodesText },
  { title: messages.locationTitle, text: messages.locationText },
  { title: messages.processTitle, text: messages.processText },
  { title: messages.alarmsTitle, text: messages.alarmsText },
  { title: messages.accessTitle, text: messages.accessText },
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
          defaultMessage="Control your mesh, your devices and the data they send."
        />
      }
    >
      <ConsoleShot />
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
