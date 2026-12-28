import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { CONTACT_URL } from "@/lib/site";

export function LandingContact(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <section className="landing-coral">
      <div className="landing-wrap">
        <h2 className="landing-h2 max-w-275">
          {formatMessage({ id: "page.home.contact.title", defaultMessage: "Contact us for deployment options." })}
        </h2>
        <a href={CONTACT_URL} className="landing-button mt-9">
          {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
        </a>
      </div>
    </section>
  );
}
