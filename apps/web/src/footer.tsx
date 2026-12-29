import { API_URL } from "@mtt/contracts/runtime";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { API_REPOSITORY, CONTACT_URL, COPYRIGHT, SITE } from "@/lib/site";

const footerLinkClass =
  "rounded-full outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** The console's footer: one line, since the rail already lists every page. */
export function Footer(): ReactElement {
  const { formatMessage } = useIntl();
  const links = [
    { href: CONTACT_URL, label: formatMessage({ id: "console.footer.contact", defaultMessage: "Contact" }) },
    { href: API_URL, label: formatMessage({ id: "console.footer.api", defaultMessage: "API" }) },
    { href: API_REPOSITORY, label: "GitHub" },
  ];
  return (
    <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-separator-border pt-4 pb-footer text-caption-1-regular text-text-secondary">
      <a href={SITE} className={footerLinkClass}>
        {COPYRIGHT}
      </a>
      <ul className="flex flex-wrap gap-x-5 gap-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} className={footerLinkClass}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
