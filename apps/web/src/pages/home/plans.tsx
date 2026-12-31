import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { StructuredData } from "@/components/structured-data";
import { APP_URL, LANDING_SECTIONS, SITE } from "@/lib/site";
import { routes } from "@/router";
import { contactLink } from "./contact-link";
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
    defaultMessage: "Same as Medium, with up to 10 meshes.",
  },
});

// `devices` is the API's limit per plan (its `registry` plans); change it there first.
// `price` is in euros per month, without VAT. `monthsFree` is what paying yearly saves; 0 shows no offer.
const MONTHS_FREE = 2;
const plans = [
  { name: messages.free, devices: 5, price: 0, monthsFree: 0, text: messages.freeText },
  { name: messages.medium, devices: 50, price: 25, monthsFree: MONTHS_FREE, text: messages.mediumText },
  { name: messages.large, devices: 250, price: 149, monthsFree: MONTHS_FREE, text: messages.largeText },
];

/** In euros per month, without VAT. */
const connectorsPrice = 49;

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
          defaultMessage="We host Mesh Things for you on these plans, priced to cover its development and infrastructure. It is open source, so hosting it on your own server is always free."
        />
      }
      wideLead
    >
      <StructuredData
        data={{
          "@type": "SoftwareApplication",
          name: "Mesh Things",
          url: APP_URL,
          image: `${APP_URL}/social-preview.png`,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: formatMessage({
            id: "page.home.meta.description",
            defaultMessage:
              "Store, process and share the data from your Meshtastic sensor network. Open source, with a hosted service that is free for up to 5 devices.",
          }),
          license: "https://www.gnu.org/licenses/agpl-3.0.html",
          publisher: { "@type": "Organization", name: "Sensical SCCL", url: SITE },
          offers: plans.map(({ name, price, text }) => ({
            "@type": "Offer",
            name: formatMessage(name),
            description: formatMessage(text),
            price,
            priceCurrency: "EUR",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price,
              priceCurrency: "EUR",
              unitCode: "MON",
              valueAddedTaxIncluded: false,
            },
          })),
        }}
      />
      <ul className="landing-columns gap-4" style={{ "--column": "250px" }}>
        {plans.map(({ name, devices, price, monthsFree, text }) => (
          <li
            key={name.id}
            className="landing-plate landing-plate-padding row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0"
          >
            <div>
              <h3 className="landing-h3">{formatMessage(name)}</h3>
              <p className="mt-6 flex flex-wrap items-baseline gap-x-2.5">
                <span className="landing-h2">{euros(price)}</span>
                <span className="landing-note text-text-secondary">
                  {formatMessage({ id: "page.home.plans.perMonth", defaultMessage: "per month" })}
                </span>
              </p>
              {price > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="flex items-baseline gap-2">
                    <span className="landing-label">{euros(price * (12 - monthsFree))}</span>
                    <span className="landing-note text-text-secondary">
                      {formatMessage({ id: "page.home.plans.perYear", defaultMessage: "per year" })}
                    </span>
                  </p>
                  {monthsFree > 0 ? (
                    <p className="flex items-center gap-2">
                      <span className="sr-only">
                        {formatMessage({
                          id: "page.home.plans.twelveMonths",
                          defaultMessage: "Twelve months at the monthly price",
                        })}
                      </span>
                      <s className="landing-note text-text-secondary">{euros(price * 12)}</s>
                      <span className="landing-discount">
                        {formatMessage(
                          {
                            id: "page.home.plans.monthsFree",
                            defaultMessage: "{months, plural, one {# month free} other {# months free}}",
                          },
                          { months: monthsFree },
                        )}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="mt-7 border-t pt-5">
              <p className="landing-label">
                {formatMessage(
                  {
                    id: "page.home.plans.devices",
                    defaultMessage: "{devices, plural, one {# device} other {# devices}}",
                  },
                  { devices },
                )}
              </p>
              <p className="landing-text mt-3">{formatMessage(text)}</p>
            </div>
            <Link
              to={routes.signup}
              className={cx(
                "landing-button mt-7 text-center",
                price > 0 ? "landing-button-outline" : "landing-button-coral",
              )}
            >
              {price > 0
                ? formatMessage({ id: "page.home.plans.createAccount", defaultMessage: "Create an account" })
                : formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
            </Link>
          </li>
        ))}
      </ul>
      <p className="landing-note mt-4 text-text-secondary">
        {formatMessage({
          id: "page.home.plans.note",
          defaultMessage:
            "Every account starts on the Free plan: request Medium or Large from your profile. Prices do not include VAT.",
        })}
      </p>
      <div className="theme-inverse landing-plate landing-plate-padding mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 text-text-primary">
        <div>
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.connectors.name", defaultMessage: "Need your data somewhere else?" })}
          </h3>
          <p className="landing-text mt-4">
            {formatMessage(
              {
                id: "page.home.plans.connectors.text",
                defaultMessage:
                  "Operators on the Medium and Large plans can add real-time data connectors for {price} a month.",
              },
              { price: euros(connectorsPrice) },
            )}
          </p>
        </div>
        <a href={`#${LANDING_SECTIONS.contact}`} className="landing-button landing-button-outline">
          {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
        </a>
      </div>
      <div className="landing-columns mt-4 gap-4" style={{ "--column": "440px" }}>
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
    </LandingSection>
  );
}
