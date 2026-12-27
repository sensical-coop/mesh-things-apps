import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SiteHeader } from "@/components/site-header";
import { LANDING_SECTIONS } from "@/lib/site";

const navLinkClass =
  "rounded-full text-body-medium text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

export function LandingHeader(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <SiteHeader
      nav={
        <nav
          aria-label={formatMessage({ id: "page.home.header.navLabel", defaultMessage: "Main" })}
          className="hidden items-center gap-7 md:flex"
        >
          <a href={`/#${LANDING_SECTIONS.why}`} className={navLinkClass}>
            {formatMessage({ id: "page.home.header.howItWorks", defaultMessage: "How it works" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.features}`} className={navLinkClass}>
            {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.faq}`} className={navLinkClass}>
            {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
          </a>
        </nav>
      }
    />
  );
}
