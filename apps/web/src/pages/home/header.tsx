import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SiteHeader } from "@/components/site-header";
import { siteLinkClass } from "@/lib/link-class";
import { LANDING_SECTIONS } from "@/lib/site";

export function LandingHeader(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <SiteHeader
      nav={
        <nav
          aria-label={formatMessage({ id: "page.home.header.navLabel", defaultMessage: "Main" })}
          className="hidden items-center gap-7 md:flex"
        >
          <a href={`/#${LANDING_SECTIONS.why}`} className={siteLinkClass}>
            {formatMessage({ id: "page.home.header.howItWorks", defaultMessage: "How it works" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.features}`} className={siteLinkClass}>
            {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
          </a>
          <a href={`/#${LANDING_SECTIONS.faq}`} className={siteLinkClass}>
            {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
          </a>
        </nav>
      }
    />
  );
}
