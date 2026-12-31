import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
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
    defaultMessage: "Same as medium, but up to 10 meshes.",
  },
});

// `devices` is the API's limit per plan (its `registry` plans); change it there first.
// `price` is in euros per month, without VAT.
const plans = [
  { name: messages.free, devices: 5, price: 0, text: messages.freeText },
  { name: messages.medium, devices: 50, price: 25, text: messages.mediumText },
  { name: messages.large, devices: 250, price: 149, text: messages.largeText },
];

/** What paying yearly saves. */
const MONTHS_FREE = 2;

/** In euros per month, without VAT. */
const connectorsPrice = 49;

/** Sets a plan's number of devices as its largest text. */
const figure = { figure: (chunks: ReactNode) => <span className="landing-plan-figure">{chunks}</span> };

/** For the English words a translation keeps. */
const emphasis = { em: (chunks: ReactNode) => <em lang="en">{chunks}</em> };

export function LandingPlans(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const euros = (amount: number) =>
    formatNumber(amount, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  return (
    <LandingSection
      id={LANDING_SECTIONS.plans}
      band="stage"
      heading={<FormattedMessage id="page.home.plans.heading" defaultMessage="There is a plan for your network." />}
      lead={
        <FormattedMessage
          id="page.home.plans.lead"
          defaultMessage="Mesh Things is available as a hosted solution under these plans. We keep our plans at minimum cost to cover for development time and infrastructure. Consider supporting our work with the plans below. Being an open source solution, self-hosted will always be available for free."
          values={emphasis}
        />
      }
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
          offers: plans.map((plan) => ({
            "@type": "Offer",
            name: formatMessage(plan.name),
            description: formatMessage(plan.text),
            price: plan.price,
            priceCurrency: "EUR",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: plan.price,
              priceCurrency: "EUR",
              unitCode: "MON",
              valueAddedTaxIncluded: false,
            },
          })),
        }}
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <PlanCard
            key={plan.name.id}
            name={formatMessage(plan.name)}
            price={euros(plan.price)}
            unit={formatMessage({ id: "page.home.plans.perMonth", defaultMessage: "per month" })}
            offer={
              plan.price > 0
                ? formatMessage(
                    {
                      id: "page.home.plans.yearly",
                      defaultMessage: "{price} per year, {months, plural, one {# month free} other {# months free}}",
                    },
                    { price: euros(plan.price * (12 - MONTHS_FREE)), months: MONTHS_FREE },
                  )
                : undefined
            }
            devices={
              <FormattedMessage
                id="page.home.plans.devices"
                defaultMessage="{devices, plural, one {<figure>#</figure> device} other {<figure>#</figure> devices}}"
                values={{ ...figure, devices: plan.devices }}
              />
            }
            text={formatMessage(plan.text)}
          >
            {plan.price > 0 ? (
              <Link to={routes.signup} className="landing-button landing-button-quiet mt-7 text-center">
                {formatMessage({ id: "page.home.hero.getStarted", defaultMessage: "Get started" })}
              </Link>
            ) : (
              <Link to={routes.signup} className="landing-button landing-button-coral mt-7 text-center">
                {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
              </Link>
            )}
          </PlanCard>
        ))}
        <PlanCard
          name={formatMessage({ id: "page.home.plans.custom.name", defaultMessage: "Custom" })}
          price={formatMessage({ id: "page.home.plans.custom.price", defaultMessage: "Let’s talk" })}
          devices={
            <FormattedMessage
              id="page.home.plans.custom.devices"
              defaultMessage="<figure>{devices, number}+</figure> devices"
              values={{ ...figure, devices: Math.max(...plans.map((plan) => plan.devices)) }}
            />
          }
          text={
            <FormattedMessage
              id="page.home.plans.custom.text"
              defaultMessage="If your network is larger than that, <contact>contact us</contact>!"
              values={contactLink}
            />
          }
        >
          <a href={`#${LANDING_SECTIONS.contact}`} className="landing-button landing-button-quiet mt-7 text-center">
            {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
          </a>
        </PlanCard>
        <li className="landing-plate landing-plate-padding xl:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="landing-h3">
              {formatMessage({
                id: "page.home.plans.connectors.name",
                defaultMessage: "Need your data somewhere else?",
              })}
            </h3>
            <a href={`#${LANDING_SECTIONS.contact}`} className="landing-inline-link">
              {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
            </a>
          </div>
          <p className="landing-text mt-3 text-text-secondary">
            <FormattedMessage
              id="page.home.plans.connectors.text"
              defaultMessage="Operators on the Medium and Large plans can add real-time data connectors for {price} a month."
              values={{ price: euros(connectorsPrice) }}
            />
          </p>
        </li>
        <li className="landing-plate landing-plate-padding xl:col-span-2">
          <h3 className="landing-h3">
            {formatMessage({ id: "page.home.plans.educators.name", defaultMessage: "Education and research" })}
          </h3>
          <p className="landing-text mt-3 text-text-secondary">
            <FormattedMessage
              id="page.home.plans.educators.text"
              defaultMessage="We offer discounts for education and research. <contact>Contact us</contact> and tell us about your project."
              values={contactLink}
            />
          </p>
        </li>
      </ul>
      <p className="landing-note mt-4 text-text-secondary">
        {formatMessage({ id: "page.home.plans.vat", defaultMessage: "* VAT not included." })}
      </p>
    </LandingSection>
  );
}

type PlanCardProps = {
  name: string;
  price: string;
  unit?: string;
  /** What paying yearly costs. */
  offer?: string;
  /** What sets the plans apart. */
  devices: ReactNode;
  text: ReactNode;
  /** The button. */
  children: ReactNode;
};

/** Its three rows line up with the other cards'. */
function PlanCard({ name, price, unit, offer, devices, text, children }: PlanCardProps): ReactElement {
  return (
    <li className="landing-plate landing-plate-padding row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0">
      <div>
        <h3 className="landing-h3">{name}</h3>
        <p className="landing-text mt-5 font-medium">{devices}</p>
        <p className="landing-text mt-4 text-text-secondary">{text}</p>
      </div>
      <div className="mt-7">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="landing-h3">{price}</span>
          {unit ? <span className="landing-note text-text-secondary">{unit}</span> : null}
        </p>
        {offer ? <p className="landing-note mt-1 text-text-secondary">{offer}</p> : null}
      </div>
      {children}
    </li>
  );
}
