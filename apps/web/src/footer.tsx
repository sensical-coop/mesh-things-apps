import { API_URL } from "@mtt/contracts/runtime";
import type { ReactElement, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { SensicalWordmark } from "@/components/sensical-wordmark";
import { BRAND_NAME } from "@/features/console/brand";
import { ConsoleBrand } from "@/features/console/ui/console-brand";
import { API_REPOSITORY, COPYRIGHT, LANDING_SECTIONS, SITE, STATUS_URL } from "@/lib/site";
import { routes } from "@/router";

const footerLinkClass =
  "flex min-h-6 w-fit items-center rounded-full outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** The console's footer. On md+ it is always in view, so its columns are short; in a low window they become a line. */
export function Footer(): ReactElement {
  const { formatMessage } = useIntl();
  const columns = [
    {
      title: formatMessage({ id: "console.footer.service", defaultMessage: "Service" }),
      links: [
        { href: STATUS_URL, label: formatMessage({ id: "console.footer.status", defaultMessage: "Status" }) },
        { href: routes.docs, label: formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" }) },
      ],
    },
    {
      title: formatMessage({ id: "console.footer.developers", defaultMessage: "Developers" }),
      links: [
        { href: `${API_URL}/docs`, label: formatMessage({ id: "console.footer.openapi", defaultMessage: "OpenAPI" }) },
        { href: API_REPOSITORY, label: "GitHub" },
      ],
    },
    {
      title: "Sensical",
      links: [
        {
          href: `${routes.home}#${LANDING_SECTIONS.contact}`,
          label: formatMessage({ id: "console.footer.contact", defaultMessage: "Contact" }),
        },
        { href: routes.terms, label: formatMessage({ id: "page.home.header.terms", defaultMessage: "Terms" }) },
      ],
    },
  ];
  return (
    <footer className="shrink-0 border-t border-separator-border text-caption-1-regular text-text-secondary">
      {/* The page's own column and gutters (console-shell.tsx), outside what scrolls. */}
      <div className="mx-auto flex w-full max-w-360 flex-wrap justify-between gap-x-10 gap-y-5 px-4 pt-5 pb-footer md:px-6 md:py-4 short:gap-y-1 short:md:py-2">
        <div>
          <NewTabLink href={SITE} aria-label={`${BRAND_NAME} × Sensical`} className={`${footerLinkClass} gap-2`}>
            <ConsoleBrand />
            <span aria-hidden>{"×"}</span>
            <SensicalWordmark className="h-2.5 text-text-primary" />
          </NewTabLink>
          {/* Without it the columns fit beside the logos on a tablet. */}
          <p className="mt-1 md:max-lg:hidden short:hidden">
            <FormattedMessage
              id="page.home.footer.tagline"
              defaultMessage="Mesh Things is a project by <sensical>Sensical SCCL</sensical> in Barcelona."
              values={{ sensical: (chunks: ReactNode) => chunks }}
            />
          </p>
          <p className="mt-1 short:hidden">{COPYRIGHT}</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4 lg:gap-x-12 short:gap-x-5">
          {columns.map(({ title, links }) => (
            <div key={title}>
              <p className="flex min-h-6 items-center text-caption-1-medium text-text-primary short:hidden">{title}</p>
              <ul aria-label={title} className="short:flex short:gap-x-5">
                {links.map((link) => (
                  <li key={link.href}>
                    <NewTabLink href={link.href} className={footerLinkClass}>
                      {link.label}
                    </NewTabLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
