import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { LANDING_SECTIONS } from "@/lib/site";
import { routes } from "@/router";

/** The landing's links, in the header or in the phone's menu, which `onFollow` closes when one leads to a section. */
export function LandingNav({ className, onFollow }: { className: string; onFollow?: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <nav aria-label={formatMessage({ id: "page.home.header.navLabel", defaultMessage: "Main" })} className={className}>
      <a href={`#${LANDING_SECTIONS.features}`} onClick={onFollow} className="landing-link">
        {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
      </a>
      <a href={`#${LANDING_SECTIONS.plans}`} onClick={onFollow} className="landing-link">
        {formatMessage({ id: "page.home.header.plans", defaultMessage: "Plans" })}
      </a>
      <a href={`#${LANDING_SECTIONS.faq}`} onClick={onFollow} className="landing-link">
        {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
      </a>
      <NewTabLink href={routes.docs} className="landing-link">
        {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
      </NewTabLink>
    </nav>
  );
}
