import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { routes } from "@/router";
import { LandingPoints } from "./points";
import { repositoryLinks } from "./repository-links";
import { LandingSection } from "./section";

const privacyLink = {
  privacy: (chunks: ReactNode) => (
    <Link to={routes.terms} hash="privacy-policy" className="landing-inline-link">
      {chunks}
    </Link>
  ),
};

export function LandingPrinciples(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      split
      heading={<FormattedMessage id="page.home.principles.heading" defaultMessage="Your data, your rules." />}
      lead={
        <FormattedMessage
          id="page.home.principles.lead"
          defaultMessage="Mesh Things respects your privacy, and its code is open for anyone to use."
        />
      }
    >
      <LandingPoints
        points={[
          {
            title: formatMessage({
              id: "page.home.principles.privacy.title",
              defaultMessage: "Your data is always yours",
            }),
            text: (
              <FormattedMessage
                id="page.home.principles.privacy.text"
                defaultMessage="GDPR friendly, no hidden cookies or analytics. Check our <privacy>Privacy Policy</privacy> for more details. Erase your data anytime."
                values={privacyLink}
              />
            ),
          },
          {
            title: formatMessage({ id: "page.home.principles.code.title", defaultMessage: "Open source" }),
            text: (
              <FormattedMessage
                id="page.home.principles.code.text"
                defaultMessage="Check <platform>the platform</platform> and <apps>the console</apps> source code on GitHub."
                values={repositoryLinks}
              />
            ),
          },
        ]}
      />
    </LandingSection>
  );
}
