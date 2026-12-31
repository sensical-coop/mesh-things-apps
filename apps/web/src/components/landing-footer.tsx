import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { API_REPOSITORY, CONTACT_URL, LANDING_SECTIONS, SITE } from "@/lib/site";
import { routes } from "@/router";

const columnClass = "flex flex-col items-start";
const headingClass = "landing-footer-heading";
const linkClass = "landing-link-small";

export function LandingFooter(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <footer className="landing-wrap w-full py-12 text-text-primary">
      <div className="flex flex-wrap justify-between gap-x-14 gap-y-10">
        <div className="max-w-100">
          <Link to={routes.home} aria-label="Mesh Things" className="landing-logo w-55">
            <MeshThingsLogo className="w-full" />
          </Link>
          <p className="landing-note mt-5 text-text-secondary">
            <FormattedMessage
              id="page.home.footer.tagline"
              defaultMessage="Mesh Things is a project by <sensical>Sensical SCCL</sensical> in Barcelona."
              values={{
                sensical: (chunks: ReactNode) => (
                  <NewTabLink href={SITE} className="landing-inline-link">
                    {chunks}
                  </NewTabLink>
                ),
              }}
            />
          </p>
        </div>
        <nav
          aria-label={formatMessage({ id: "page.home.footer.navLabel", defaultMessage: "Site" })}
          className="flex flex-wrap gap-x-16 gap-y-8 lg:gap-x-24"
        >
          <div className={columnClass}>
            <p className={headingClass}>
              {formatMessage({ id: "page.home.footer.product", defaultMessage: "Product" })}
            </p>
            <a href={`/#${LANDING_SECTIONS.features}`} className={linkClass}>
              {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
            </a>
            <a href={`/#${LANDING_SECTIONS.plans}`} className={linkClass}>
              {formatMessage({ id: "page.home.header.plans", defaultMessage: "Plans" })}
            </a>
            <a href={`/#${LANDING_SECTIONS.faq}`} className={linkClass}>
              {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
            </a>
            <NewTabLink href={routes.docs} className={linkClass}>
              {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
            </NewTabLink>
            <NewTabLink href={API_REPOSITORY} className={linkClass}>
              {"GitHub"}
            </NewTabLink>
            <Link to={routes.login} className={linkClass}>
              {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
            </Link>
            <Link to={routes.signup} className={linkClass}>
              {formatMessage({ id: "page.home.header.signUp", defaultMessage: "Sign up" })}
            </Link>
          </div>
          <div className={columnClass}>
            <p className={headingClass}>{"Sensical"}</p>
            <NewTabLink href={SITE} className={linkClass}>
              {formatMessage({ id: "page.home.footer.website", defaultMessage: "Website" })}
            </NewTabLink>
            <NewTabLink href={CONTACT_URL} className={linkClass}>
              {formatMessage({ id: "page.home.footer.contact", defaultMessage: "Contact" })}
            </NewTabLink>
            <Link to={routes.terms} className={linkClass}>
              {formatMessage({ id: "page.home.header.terms", defaultMessage: "Terms" })}
            </Link>
            <Link to={routes.dpa} className={linkClass}>
              {formatMessage({ id: "page.home.footer.dpa", defaultMessage: "Data processing" })}
            </Link>
          </div>
        </nav>
      </div>
      <p className="landing-legal mt-10 text-text-secondary">
        <FormattedMessage
          id="page.home.footer.trademarks"
          defaultMessage="Meshtastic® is a registered trademark of Meshtastic LLC. Meshtastic software components are released under various licenses, see <github>GitHub</github> for details. No warranty is provided - use at your own risk. This site is not affiliated with or endorsed by the Meshtastic project. LoRa® and LoRaWAN® are trademarks of their respective owners."
          values={{
            github: (chunks: ReactNode) => (
              <NewTabLink href="https://github.com/meshtastic" className="landing-inline-link">
                {chunks}
              </NewTabLink>
            ),
          }}
        />
      </p>
    </footer>
  );
}
