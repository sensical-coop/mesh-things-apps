import type { ReactElement } from "react";
import { defineMessages, FormattedMessage } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { LandingPoints } from "./points";
import { LandingSection } from "./section";

const messages = defineMessages({
  registerTitle: { id: "page.home.steps.register.title", defaultMessage: "Register a mesh" },
  registerText: {
    id: "page.home.steps.register.text",
    defaultMessage: "Add your PSKs and your gateways, and Mesh Things will discover the other nodes automatically.",
  },
  receiveTitle: { id: "page.home.steps.receive.title", defaultMessage: "Start receiving data" },
  receiveText: {
    id: "page.home.steps.receive.text",
    defaultMessage: "Telemetry, position and nodeinfo packets are stored as they arrive.",
  },
  actTitle: { id: "page.home.steps.act.title", defaultMessage: "Access your data and act on it" },
  actText: {
    id: "page.home.steps.act.text",
    defaultMessage: "See your data in real time, process it and set alarms for the values that matter to you.",
  },
});

const steps = [
  { title: messages.registerTitle, text: messages.registerText },
  { title: messages.receiveTitle, text: messages.receiveText },
  { title: messages.actTitle, text: messages.actText },
];

export function LandingSteps(): ReactElement {
  return (
    <LandingSection
      id={LANDING_SECTIONS.how}
      className="landing-section-end"
      heading={<FormattedMessage id="page.home.steps.heading" defaultMessage="Get started in three steps." />}
    >
      <LandingPoints points={steps} numbered />
    </LandingSection>
  );
}
