import type { ReactElement } from "react";
import { FormattedMessage } from "react-intl";
import { repositoryLinks } from "./repository-links";
import { LandingSection } from "./section";

const plateClass = "landing-plate landing-plate-padding min-w-0";
const noteClass = "mt-4 landing-note text-text-secondary";

export function LandingPrinciples(): ReactElement {
  return (
    <LandingSection
      band
      heading={
        <FormattedMessage
          id="page.home.principles.heading"
          defaultMessage="When anyone can make an app with AI in five minutes, the details are what matter."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.principles.lead"
          defaultMessage="We want a data system that doesn’t hurt to look at, that respects your privacy and whose code is open for anyone to read."
        />
      }
    >
      <div className="landing-columns gap-4" style={{ "--column": "440px" }}>
        <div className={plateClass}>
          <h3 className="landing-h3">
            <FormattedMessage id="page.home.principles.privacy.title" defaultMessage="Your data stays yours" />
          </h3>
          <p className="landing-text mt-5">
            <FormattedMessage
              id="page.home.principles.privacy.text"
              defaultMessage="New meshes are private and your data is stored in the European Union. We include a GDPR data processing agreement, we don’t use analytics cookies, and we erase your data 30 days after you delete your account."
            />
          </p>
          <p className={noteClass}>
            <FormattedMessage
              id="page.home.principles.privacy.note"
              defaultMessage="This applies to the service we host, and you make those choices yourself when you run your own server."
            />
          </p>
        </div>
        <div className={plateClass}>
          <h3 className="landing-h3">
            <FormattedMessage id="page.home.principles.code.title" defaultMessage="Our code is open" />
          </h3>
          <p className="landing-text mt-5">
            <FormattedMessage
              id="page.home.principles.code.text"
              defaultMessage="Read the code of <platform>the platform</platform> and of <apps>the console and website</apps> on GitHub, change it and run it on your own server. You can also take your data out as CSV files or through the REST API."
              values={repositoryLinks}
            />
          </p>
          <p className={noteClass}>
            <FormattedMessage
              id="page.home.principles.code.note"
              defaultMessage="Everything is released under the AGPL-3.0 licence."
            />
          </p>
        </div>
      </div>
    </LandingSection>
  );
}
