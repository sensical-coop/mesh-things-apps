import { API_URL } from "@mtt/contracts/runtime";
import { BrandMark } from "@mtt/features/brand/ui/brand-mark";
import { ButtonLink } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiGithubLine, RiLinkedinLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { SITE } from "@/lib/site";
import { routes } from "@/router";

const socials = [
  { href: "https://github.com/sensical-coop/", label: "GitHub", icon: RiGithubLine },
  {
    href: "https://www.linkedin.com/company/sensical-sccl/",
    label: "LinkedIn",
    icon: RiLinkedinLine,
  },
] as const;

const footerLinkClass =
  "rounded-full text-body-medium text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

function FooterColumn({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption-1-caps text-text-tertiary uppercase">{title}</p>
      {children}
    </div>
  );
}

export function Footer(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <footer className="mt-auto flex flex-col gap-8 pb-footer sm:pb-footer-sm">
      <div className="flex flex-col gap-8 @xl/page:flex-row @xl/page:items-start @xl/page:justify-between @xl/page:gap-16">
        <div className="flex max-w-sm flex-col gap-3">
          <a
            href={SITE}
            aria-label="Sensical"
            className="w-fit rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <BrandMark className="h-3.5" />
          </a>
          <p className="text-body-regular text-text-secondary">
            {formatMessage({
              id: "console.footer.tagline",
              defaultMessage:
                "Storage and management interface for Meshtastic-based sensor networks. Built by Sensical SCCL in Barcelona.",
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-10">
          <FooterColumn title={formatMessage({ id: "console.footer.product", defaultMessage: "Product" })}>
            <nav
              aria-label={formatMessage({ id: "console.footer.product", defaultMessage: "Product" })}
              className="flex flex-col gap-2"
            >
              <Link to={routes.meshes} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.meshes", defaultMessage: "Meshes" })}
              </Link>
              <Link to={routes.devices} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.devices", defaultMessage: "Devices" })}
              </Link>
              <Link to={routes.alarms} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.alarms", defaultMessage: "Alarms" })}
              </Link>
              <Link to={routes.blueprints} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.blueprints", defaultMessage: "Blueprints" })}
              </Link>
            </nav>
          </FooterColumn>
          <FooterColumn title="Sensical">
            <nav aria-label="Sensical" className="flex flex-col gap-2">
              <a href={SITE} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.website", defaultMessage: "Website" })}
              </a>
              <a href={`${SITE}/contact`} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.contact", defaultMessage: "Contact" })}
              </a>
              <a href={API_URL} className={footerLinkClass}>
                {formatMessage({ id: "console.footer.api", defaultMessage: "API" })}
              </a>
            </nav>
          </FooterColumn>
        </div>
      </div>
      <div className="flex flex-col gap-4 @xl/page:flex-row @xl/page:items-center @xl/page:justify-between">
        <p className="text-caption-1-medium text-text-tertiary">© 2026 Sensical SCCL</p>
        <ul className="flex gap-2">
          {socials.map((social) => (
            <li key={social.href}>
              <ButtonLink
                href={social.href}
                target="_blank"
                rel="noreferrer"
                variant="secondary"
                size="small"
                iconOnly
                leadingIcon={social.icon}
                aria-label={social.label}
                className="rounded-full"
              />
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
