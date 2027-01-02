import { API_URL } from "@mtt/contracts/runtime";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { SensicalWordmark } from "@/components/sensical-wordmark";
import { BRAND_NAME } from "@/features/console/brand";
import { ConsoleBrand } from "@/features/console/ui/console-brand";
import { API_REPOSITORY, COPYRIGHT, LANDING_SECTIONS, SITE, STATUS_URL } from "@/lib/site";
import { routes } from "@/router";

const footerLinkClass =
  "flex min-h-6 items-center rounded-full outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** The console's footer: one line where it fits, since the rail already lists every page. */
export function Footer(): ReactElement {
  const { formatMessage } = useIntl();
  const links = [
    { href: STATUS_URL, label: formatMessage({ id: "console.footer.status", defaultMessage: "Status" }) },
    { href: routes.docs, label: formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" }) },
    { href: `${API_URL}/docs`, label: formatMessage({ id: "console.footer.openapi", defaultMessage: "OpenAPI" }) },
    { href: API_REPOSITORY, label: "GitHub" },
    {
      href: `${routes.home}#${LANDING_SECTIONS.contact}`,
      label: formatMessage({ id: "console.footer.contact", defaultMessage: "Contact" }),
    },
  ];
  return (
    <footer className="shrink-0 border-t border-separator-border text-caption-1-regular text-text-secondary">
      {/* The page's own column and gutters (console-shell.tsx), outside what scrolls. */}
      <div className="mx-auto flex w-full max-w-360 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-footer md:px-6 md:py-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <NewTabLink href={SITE} aria-label={`${BRAND_NAME} × Sensical`} className={`${footerLinkClass} gap-2`}>
            <ConsoleBrand />
            <span aria-hidden>{"×"}</span>
            <SensicalWordmark className="h-3 text-text-primary" />
          </NewTabLink>
          <p>{COPYRIGHT}</p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map((link) => (
            <li key={link.href}>
              <NewTabLink href={link.href} className={footerLinkClass}>
                {link.label}
              </NewTabLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
