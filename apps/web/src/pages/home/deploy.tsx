import type { ReactElement } from "react";
import { defineMessages, FormattedMessage } from "react-intl";
import { LandingPoints } from "./points";
import { LandingSplitSection } from "./split-section";

const messages = defineMessages({
  raspberryTitle: { id: "page.home.deploy.raspberry.title", defaultMessage: "Raspberry Pi" },
  raspberryText: {
    id: "page.home.deploy.raspberry.text",
    defaultMessage: "The lite version receives, decodes and stores your data, and it also sends alarms.",
  },
  cloudTitle: { id: "page.home.deploy.cloud.title", defaultMessage: "Cloud server" },
  cloudText: {
    id: "page.home.deploy.cloud.text",
    defaultMessage: "The full version adds quality checks, sharing over MQTT and a long-term archive.",
  },
});

const points = [
  { title: messages.raspberryTitle, text: messages.raspberryText },
  { title: messages.cloudTitle, text: messages.cloudText },
];

export function LandingDeploy(): ReactElement {
  return (
    <LandingSplitSection
      heading={<FormattedMessage id="page.home.deploy.heading" defaultMessage="Deploy it where you need it." />}
    >
      <LandingPoints points={points} />
    </LandingSplitSection>
  );
}
