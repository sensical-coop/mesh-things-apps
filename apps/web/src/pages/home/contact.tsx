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
    <section id={LANDING_SECTIONS.contact} className="landing-coral">
      <div className="landing-wrap landing-section flex flex-wrap items-center justify-between gap-x-16 gap-y-7">
        <h2 className="landing-h2 max-w-160">
          {formatMessage({ id: "page.home.contact.title", defaultMessage: "Contact us for deployment options." })}
        </h2>
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`} className="landing-button">
          {formatMessage({ id: "page.home.contact.action", defaultMessage: "Contact us" })}
        </a>
      </div>
    </section>
  );
}
