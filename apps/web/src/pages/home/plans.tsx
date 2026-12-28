import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { routes } from "@/router";
import { LandingSection } from "./section";

const messages = defineMessages({
  free: { id: "page.home.plans.free.name", defaultMessage: "Free" },
  freeText: {
    id: "page.home.plans.free.text",
    defaultMessage: "Connect one mesh, and we keep its readings for 180 days.",
  },
  medium: { id: "page.home.plans.medium.name", defaultMessage: "Medium" },
  mediumText: {
    id: "page.home.plans.medium.text",
    defaultMessage:
      "Connect up to 3 meshes, receive data from another MQTT broker and share your readings with 2 other services.",
  },
  large: { id: "page.home.plans.large.name", defaultMessage: "Large" },
  largeText: {
    id: "page.home.plans.large.text",
    defaultMessage:
      "Connect up to 10 meshes, and the connections to other brokers and services are the same as on Medium.",
  },
});

// The API's limits per plan (its `registry` plans); change them there first.
const plans = [
  { name: messages.free, devices: 5, text: messages.freeText },
  { name: messages.medium, devices: 50, text: messages.mediumText },
  { name: messages.large, devices: 250, text: messages.largeText },
];

export function LandingPlans(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  return (
    <LandingSection
      id={LANDING_SECTIONS.plans}
      heading={
        <FormattedMessage id="page.home.plans.heading" defaultMessage="Choose a plan by the size of your network." />
      }
      lead={
        <FormattedMessage
          id="page.home.plans.lead"
          defaultMessage="Plans are for the service we host for you, and there are no plan limits when you run Mesh Things on your own server."
        />
      }
    >
      <ul className="landing-columns gap-4" style={{ "--column": "230px" }}>
        {plans.map(({ name, devices, text }) => (
          <li key={name.id} className="landing-plate landing-plate-padding min-w-0">
            <h3 className="landing-h3">{formatMessage(name)}</h3>
            <p className="landing-figure-large mt-6 lg:mt-10">{formatNumber(devices)}</p>
            <p className="landing-note mt-3.5 text-text-secondary">
              {formatMessage({ id: "page.home.plans.activeDevices", defaultMessage: "active devices" })}
            </p>
            <p className="landing-text mt-6">{formatMessage(text)}</p>
          </li>
        ))}
      </ul>
      <div className="landing-plate landing-plate-padding mt-4 flex flex-wrap items-center justify-between gap-4">
        <h3 className="landing-h3">{formatMessage({ id: "page.home.plans.custom.name", defaultMessage: "Custom" })}</h3>
        <p className="landing-text w-full md:w-[calc(66.667%-30px)]">
          {formatMessage({
            id: "page.home.plans.custom.text",
            defaultMessage: "If your network is larger than that, we agree on the limits with you.",
          })}
        </p>
      </div>
      <Link to={routes.signup} className="landing-button mt-7 lg:mt-10">
        {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
      </Link>
    </LandingSection>
  );
}
