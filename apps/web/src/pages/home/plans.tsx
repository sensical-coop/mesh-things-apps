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
  medium: { id: "page.home.plans.medium.name", defaultMessage: "Medium" },
  large: { id: "page.home.plans.large.name", defaultMessage: "Large" },
  retention: { id: "page.home.plans.retention", defaultMessage: "Data kept for 180 days" },
  storage: { id: "page.home.plans.storage", defaultMessage: "No limit on data storage" },
  perMonth: { id: "page.home.plans.perMonth", defaultMessage: "per month" },
  perMonthVat: { id: "page.home.plans.perMonthVat", defaultMessage: "per month + VAT" },
});

// `devices` is the API's limit per plan (its `registry` plans); change it there first.
// `price` is in euros per month, without VAT.
const plans = [
  { name: messages.free, devices: 5, meshes: 1, data: messages.retention, price: 0 },
  { name: messages.medium, devices: 50, meshes: 3, data: messages.storage, price: 25 },
  { name: messages.large, devices: 250, meshes: 10, data: messages.storage, price: 149 },
];
const MOST_DEVICES = Math.max(...plans.map(({ devices }) => devices));

/** What paying yearly saves. */
const MONTHS_FREE = 2;

/** In euros per month, without VAT. */
const connectorsPrice = 49;

export function LandingPlans(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const euros = (amount: number) =>
    formatNumber(amount, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const limits = ({ devices, meshes, data }: (typeof plans)[number]) => [
    formatMessage(
      { id: "page.home.plans.devices", defaultMessage: "{devices, plural, one {# device} other {# devices}}" },
      { devices },
    ),
    formatMessage(
      { id: "page.home.plans.meshes", defaultMessage: "{meshes, plural, one {# mesh} other {Up to # meshes}}" },
      { meshes },
    ),
    formatMessage(data),
  ];
  return (
    <LandingSection
      id={LANDING_SECTIONS.plans}
      band="stage"
      heading={<FormattedMessage id="page.home.plans.heading" defaultMessage="There is a plan for your network." />}
      lead={
        <FormattedMessage
          id="page.home.plans.lead"
          defaultMessage="Start on the Free plan, and request a larger one from your profile when you need it. Mesh Things is open source, so hosting it on your own server is always free."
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
            description: limits(plan).join(". "),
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
            unit={formatMessage(plan.price > 0 ? messages.perMonthVat : messages.perMonth)}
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
            limits={limits(plan)}
          >
            {plan.price > 0 ? (
              <Link to={routes.signup} className="landing-button landing-button-quiet mt-7 text-center">
                {formatMessage({ id: "page.home.plans.createAccount", defaultMessage: "Create an account" })}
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
          limits={[
            formatMessage(
              { id: "page.home.plans.custom.devices", defaultMessage: "More than {devices} devices" },
              { devices: MOST_DEVICES },
            ),
            formatMessage({ id: "page.home.plans.custom.limits", defaultMessage: "Limits agreed with you" }),
          ]}
        >
          <a href={`#${LANDING_SECTIONS.contact}`} className="landing-button landing-button-quiet mt-7 text-center">
            {formatMessage({ id: "page.home.plans.custom.action", defaultMessage: "Contact us" })}
          </a>
        </PlanCard>
        <li className="landing-plate landing-plate-padding xl:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="landing-h3">
              {formatMessage({ id: "page.home.plans.connectors.name", defaultMessage: "Data connectors" })}
            </h3>
            <p className="flex items-baseline gap-2">
              <span className="landing-h3">{euros(connectorsPrice)}</span>
              <span className="landing-note text-text-secondary">{formatMessage(messages.perMonthVat)}</span>
            </p>
          </div>
          <p className="landing-text mt-3 text-text-secondary">
            <FormattedMessage
              id="page.home.plans.connectors.text"
              defaultMessage="Send your readings to another system as they arrive. An add-on to Medium and Large, for operators. <contact>Ask us for one</contact>."
              values={contactLink}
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
              defaultMessage="We offer discounts for these projects. <contact>Tell us about yours</contact>."
              values={contactLink}
            />
          </p>
        </li>
      </ul>
    </LandingSection>
  );
}

type PlanCardProps = {
  name: string;
  price: string;
  unit?: string;
  /** What paying yearly costs. */
  offer?: string;
  /** The first one is what sets the plans apart. */
  limits: ReadonlyArray<string>;
  /** The button. */
  children: ReactNode;
};

/** Its three rows line up with the other cards'. */
function PlanCard({ name, price, unit, offer, limits, children }: PlanCardProps): ReactElement {
  return (
    <li className="landing-plate landing-plate-padding row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0">
      <div>
        <h3 className="landing-h3">{name}</h3>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
          <span className="landing-price">{price}</span>
          {unit ? <span className="landing-note text-text-secondary">{unit}</span> : null}
        </p>
        {offer ? <p className="landing-note mt-2 text-text-secondary">{offer}</p> : null}
      </div>
      <ul className="landing-text mt-7 grid content-start gap-1 text-text-secondary">
        {limits.map((limit, index) => (
          <li key={limit} className={index === 0 ? "font-medium text-text-primary" : undefined}>
            {limit}
          </li>
        ))}
      </ul>
      {children}
    </li>
  );
}
