import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { API_REPOSITORY, CONTACT_URL, LANDING_SECTIONS, SITE } from "@/lib/site";
import { routes } from "@/router";

const linkClass = "landing-link-small";

export function LandingFooter(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <footer className="landing-wrap w-full py-12 text-text-primary">
      <div className="flex flex-wrap justify-between gap-x-14 gap-y-8">
        <MeshThingsLogo className="w-55" />
        <nav
          aria-label={formatMessage({ id: "page.home.footer.navLabel", defaultMessage: "Site" })}
          className="-mt-2 flex flex-wrap gap-x-7"
        >
          <a href={`/#${LANDING_SECTIONS.features}`} className={linkClass}>
            {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.how}`} className={linkClass}>
            {formatMessage({ id: "page.home.header.howItWorks", defaultMessage: "How it works" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.plans}`} className={linkClass}>
            {formatMessage({ id: "page.home.header.plans", defaultMessage: "Plans" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.faq}`} className={linkClass}>
            {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
          </a>
          <a href={routes.docs} className={linkClass}>
            {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
          </a>
          <a href={API_REPOSITORY} className={linkClass}>
            {"GitHub"}
          </a>
          <a href={CONTACT_URL} className={linkClass}>
            {formatMessage({ id: "page.home.footer.contact", defaultMessage: "Contact" })}
          </a>
          <Link to={routes.terms} className={linkClass}>
            {formatMessage({ id: "page.home.header.terms", defaultMessage: "Terms" })}
          </Link>
          <Link to={routes.dpa} className={linkClass}>
            {formatMessage({ id: "page.home.footer.dpa", defaultMessage: "Data processing" })}
          </Link>
          <Link to={routes.signup} className={linkClass}>
            {formatMessage({ id: "page.home.header.signUp", defaultMessage: "Sign up" })}
          </Link>
          <Link to={routes.login} className={linkClass}>
            {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
          </Link>
        </nav>
      </div>
      <p className="landing-note mt-8 text-text-secondary">
        <FormattedMessage
          id="page.home.footer.tagline"
          defaultMessage="Mesh Things stores and shows the data from Meshtastic networks, and it is built by <sensical>Sensical SCCL</sensical> in Barcelona."
          values={{
            sensical: (chunks: ReactNode) => (
              <a href={SITE} className="landing-inline-link">
                {chunks}
              </a>
            ),
          }}
        />
      </p>
      <p className="landing-legal mt-2 text-text-secondary">
        <FormattedMessage
          id="page.home.footer.trademarks"
          defaultMessage="Meshtastic® is a registered trademark of Meshtastic LLC. Meshtastic software components are released under various licenses, see <github>GitHub</github> for details. No warranty is provided - use at your own risk. This site is not affiliated with or endorsed by the Meshtastic project. LoRa® and LoRaWAN® are trademarks of their respective owners."
          values={{
            github: (chunks: ReactNode) => (
              <a href="https://github.com/meshtastic" className="landing-inline-link">
                {chunks}
              </a>
            ),
          }}
        />
      </p>
    </footer>
  );
}
