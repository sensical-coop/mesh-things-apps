import { RiKey2Line, RiNotification3Line, RiShieldKeyholeLine, RiUserLine } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { routes } from "@/router";

export const PROFILE_SECTIONS = ["account", "access", "notifications", "api-keys"] as const;
type ProfileSection = (typeof PROFILE_SECTIONS)[number];

const TITLES: Record<ProfileSection, MessageDescriptor> = defineMessages({
  account: { id: "page.profile.panel.title", defaultMessage: "Account" },
  access: { id: "page.profile.access.title", defaultMessage: "Access" },
  notifications: { id: "page.profile.notifications.title", defaultMessage: "Notifications" },
  "api-keys": { id: "feature.apiKey.title", defaultMessage: "API keys" },
});

const ICONS: Record<ProfileSection, RemixiconComponentType> = {
  account: RiUserLine,
  access: RiShieldKeyholeLine,
  notifications: RiNotification3Line,
  "api-keys": RiKey2Line,
};

/** The profile's sections: beside the content, or in a row above it on a narrow page. */
export function ProfileRail({ section }: { section: ProfileSection }): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <nav
      aria-label={formatMessage({ id: "page.profile.sections", defaultMessage: "Profile sections" })}
      className="flex shrink-0 flex-wrap gap-1 @3xl/page:w-48 @3xl/page:flex-col"
    >
      {PROFILE_SECTIONS.map((item) => {
        const Icon = ICONS[item];
        return (
          <Link
            key={item}
            to={routes.profile}
            search={item === "account" ? {} : { tab: item }}
            // The router would also mark Account, which has no parameter, on every other section.
            activeOptions={{ exact: true }}
            aria-current={item === section ? "page" : undefined}
            className={
              "group/section flex min-h-11 items-center gap-2 rounded-2lg px-3 text-body-medium text-text-secondary outline-hidden " +
              "focus-visible:ring-2 focus-visible:ring-border-focus-ring @3xl/page:min-h-9 @3xl/page:px-2 " +
              "not-aria-[current=page]:hover:bg-background-primary-hover " +
              "aria-[current=page]:bg-background-tertiary-default aria-[current=page]:text-text-primary"
            }
          >
            <Icon
              aria-hidden
              className="size-4 shrink-0 text-foreground-icon-secondary group-aria-[current=page]/section:text-foreground-icon-primary"
            />
            {formatMessage(TITLES[item])}
          </Link>
        );
      })}
    </nav>
  );
}
