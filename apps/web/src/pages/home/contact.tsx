import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { CONTACT_EMAIL, LANDING_SECTIONS } from "@/lib/site";

export function LandingContact(): ReactElement {
  const { formatMessage } = useIntl();
  const subject = formatMessage({
    id: "page.home.contact.subject",
    defaultMessage: "Question about Mesh Things plans",
  });
  return (
    <section id={LANDING_SECTIONS.contact} className="landing-coral landing-contact">
      <div className="landing-wrap">
        <h2 className="landing-h2 max-w-275">
          {formatMessage({ id: "page.home.contact.title", defaultMessage: "Contact us for deployment options." })}
        </h2>
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`} className="landing-button mt-9">
          {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
        </a>
      </div>
    </section>
  );
}
