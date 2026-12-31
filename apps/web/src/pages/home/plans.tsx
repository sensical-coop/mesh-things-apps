import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { CONTACT_URL, LANDING_SECTIONS } from "@/lib/site";
import { routes } from "@/router";
import { LandingSection } from "./section";

const messages = defineMessages({
  free: { id: "page.home.plans.free.name", defaultMessage: "Free" },
  freeText: {
    id: "page.home.plans.free.text",
    defaultMessage: "Connect one small mesh. Data is kept free of charge for 180 days.",
  },
  medium: { id: "page.home.plans.medium.name", defaultMessage: "Medium" },
  mediumText: {
    id: "page.home.plans.medium.text",
    defaultMessage: "Connect up to 3 meshes. No limit on data storage.",
  },
  large: { id: "page.home.plans.large.name", defaultMessage: "Large" },
  largeText: {
    id: "page.home.plans.large.text",
    defaultMessage: "Same as medium, but up to 10 meshes.",
  },
});

// `devices` is the API's limit per plan (its `registry` plans); change it there first.
// `price` is in euros per month, without VAT. `discount` is the percentage off twelve months when paid yearly; 0 shows none.
const plans = [
  { name: messages.free, devices: 5, price: 0, discount: 0, text: messages.freeText },
  { name: messages.medium, devices: 50, price: 25, discount: 15, text: messages.mediumText },
  { name: messages.large, devices: 250, price: 149, discount: 20, text: messages.largeText },
];

/** For the English words a translation keeps. */
const emphasis = { em: (chunks: ReactNode) => <em lang="en">{chunks}</em> };

const contactLink = {
  contact: (chunks: ReactNode) => (
    <NewTabLink href={CONTACT_URL} className="landing-inline-link">
      {chunks}
    </NewTabLink>
  ),
};

export function LandingPlans(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const euros = (amount: number) =>
    formatNumber(amount, {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    });
  return (
    <LandingSection
      id={LANDING_SECTIONS.plans}
      className="landing-section-end"
      heading={<FormattedMessage id="page.home.plans.heading" defaultMessage="There is a plan for your network." />}
      lead={
        <FormattedMessage
          id="page.home.plans.lead"
          defaultMessage="Mesh Things is available as a hosted solution under these plans. We keep our plans at minimum cost to cover for development time and infrastructure. Consider supporting our work with the plans below. Being an open source solution, self-hosted will always be available for free."
          values={emphasis}
        />
      }
      wideLead
    >
      <ul className="landing-columns gap-4" style={{ "--column": "230px" }}>
        {plans.map(({ name, devices, price, discount, text }) => (
          <li
            key={name.id}
            className="landing-plate landing-plate-padding row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0"
          >
            <div>
              <h3 className="landing-h3">{formatMessage(name)}</h3>
              <p className="landing-figure-large mt-6 lg:mt-10">{formatNumber(devices)}</p>
              <p className="landing-note mt-3.5 text-text-secondary">
                {formatMessage({ id: "page.home.plans.activeDevices", defaultMessage: "devices" })}
              </p>
              <p className="landing-text mt-6 mb-7">{formatMessage(text)}</p>
            </div>
            <div className="border-t pt-5">
              <p className="flex items-baseline gap-2">
                <span className="landing-h3">{euros(price)}</span>
                <span className="landing-note text-text-secondary">
                  {formatMessage({ id: "page.home.plans.perMonth", defaultMessage: "per month" })}
                </span>
              </p>
              {price > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="flex items-baseline gap-2">
                    <span className="landing-label">{euros((price * 12 * (100 - discount)) / 100)}</span>
                    <span className="landing-note text-text-secondary">
                      {formatMessage({ id: "page.home.plans.perYear", defaultMessage: "per year" })}
                    </span>
                  </p>
                  {discount > 0 ? (
                    <p className="flex items-center gap-2">
                      <span className="sr-only">
                        {formatMessage({
                          id: "page.home.plans.twelveMonths",
                          defaultMessage: "Twelve months at the monthly price",
                        })}
                      </span>
                      <s className="landing-note text-text-secondary">{euros(price * 12)}</s>
                      <span className="landing-discount">{formatNumber(-discount / 100, { style: "percent" })}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <p className="landing-note mt-4 text-text-secondary">
        {formatMessage({ id: "page.home.plans.vat", defaultMessage: "VAT is not included in the prices." })}
      </p>
      <div className="landing-columns mt-6 gap-4" style={{ "--column": "440px" }}>
        <div className="landing-plate landing-plate-padding min-w-0">
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.custom.name", defaultMessage: "Custom" })}
          </h3>
          <p className="landing-text mt-4">
            <FormattedMessage
              id="page.home.plans.custom.text"
              defaultMessage="If your network is larger than that, <contact>contact us</contact>!"
              values={contactLink}
            />
          </p>
        </div>
        <div className="landing-plate landing-plate-padding min-w-0">
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.educators.name", defaultMessage: "Education and research" })}
          </h3>
          <p className="landing-text mt-4">
            <FormattedMessage
              id="page.home.plans.educators.text"
              defaultMessage="We offer discounts for education and research. <contact>Contact us</contact> and tell us about your project."
              values={contactLink}
            />
          </p>
        </div>
      </div>
      <div className="mt-9 text-center lg:mt-14">
        <Link to={routes.signup} className="landing-button landing-button-large">
          {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
        </Link>
      </div>
    </LandingSection>
  );
}
