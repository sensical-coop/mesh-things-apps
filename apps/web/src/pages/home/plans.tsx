import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { CONTACT_URL, LANDING_SECTIONS } from "@/lib/site";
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
      <div className="landing-columns mt-4 gap-4" style={{ "--column": "440px" }}>
        <div className="landing-plate landing-plate-padding min-w-0">
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.custom.name", defaultMessage: "Custom" })}
          </h3>
          <p className="landing-text mt-4">
            {formatMessage({
              id: "page.home.plans.custom.text",
              defaultMessage: "If your network is larger than that, we agree on the limits with you.",
            })}
          </p>
        </div>
        <div className="landing-plate landing-plate-padding min-w-0">
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.educators.name", defaultMessage: "Educators" })}
          </h3>
          <p className="landing-text mt-4">
            <FormattedMessage
              id="page.home.plans.educators.text"
              defaultMessage="We offer discounts for educators. <contact>Contact us</contact> and tell us about your class or project."
              values={{
                contact: (chunks: ReactNode) => (
                  <a href={CONTACT_URL} className="landing-inline-link">
                    {chunks}
                  </a>
                ),
              }}
            />
          </p>
        </div>
      </div>
      <Link to={routes.signup} className="landing-button mt-7 lg:mt-10">
        {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
      </Link>
    </LandingSection>
  );
}
