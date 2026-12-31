import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage } from "react-intl";
import { routes } from "@/router";
import { repositoryLinks } from "./repository-links";
import { LandingSection } from "./section";

const plateClass = "landing-plate landing-plate-padding min-w-0";

const privacyLink = {
  privacy: (chunks: ReactNode) => (
    <Link to={routes.terms} hash="privacy-policy" className="landing-inline-link">
      {chunks}
    </Link>
  ),
};

export function LandingPrinciples(): ReactElement {
  return (
    <LandingSection
      band
      heading={<FormattedMessage id="page.home.principles.heading" defaultMessage="Your data, your rules" />}
      lead={
        <FormattedMessage
          id="page.home.principles.lead"
          defaultMessage="Mesh things respects your privacy and it's open for anyone to use."
        />
      }
      wideLead
    >
      <div className="landing-columns w-full gap-4">
        <div className={plateClass}>
          <h3 className="landing-h3">
            <FormattedMessage id="page.home.principles.privacy.title" defaultMessage="Your data is always yours" />
          </h3>
          <p className="landing-text mt-5">
            <FormattedMessage
              id="page.home.principles.privacy.text"
              defaultMessage="GDPR friendly, no hidden cookies or analytics. Check our <privacy>Privacy Policy</privacy> for more details. Erase your data anytime."
              values={privacyLink}
            />
          </p>
        </div>
        <div className={plateClass}>
          <h3 className="landing-h3">
            <FormattedMessage id="page.home.principles.code.title" defaultMessage="Open source" />
          </h3>
          <p className="landing-text mt-5">
            <FormattedMessage
              id="page.home.principles.code.text"
              defaultMessage="Check <platform>the platform</platform> and <apps>the console</apps> source code on GitHub."
              values={repositoryLinks}
            />
          </p>
        </div>
        <div className={plateClass}>
          <h3 className="landing-h3">
            <FormattedMessage id="page.home.principles.design.title" defaultMessage="Carefully designed" />
          </h3>
          <p className="landing-text mt-5">
            <FormattedMessage
              id="page.home.principles.design.text"
              defaultMessage="We've been doing this for quite some time, and we pay great attention to detail."
            />
          </p>
        </div>
      </div>
    </LandingSection>
  );
}
