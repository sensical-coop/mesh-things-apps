import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiLogoutBoxRLine, RiPriceTag3Line, RiUserLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { OwnerAvatar } from "@/features/auth/ui/owner-avatar";
import { useLogout } from "@/features/auth/use-logout";
import { useMe } from "@/features/auth/use-me";
import { useMyPlanQuery } from "@/features/plan/queries";
import { routes } from "@/router";
import { CONSOLE_PAGES } from "../pages";

const itemClass =
  "gap-2 px-2 py-1.5 text-body-medium hover:bg-dropdown-item-hover-background focus:bg-dropdown-item-hover-background data-highlighted:bg-dropdown-item-hover-background";

export function ConsoleProfileMenu(): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const hasPlan = useMyPlanQuery().data?.limits_enabled === true;
  const logout = useLogout();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={formatMessage(CONSOLE_PAGES.profile.title)}
            className="-me-1 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset data-popup-open:bg-background-primary-hover"
          />
        }
      >
        <OwnerAvatar name={me?.name || me?.email || ""} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto max-w-[calc(100vw-2rem)] min-w-56">
        <div className="flex flex-col px-2 py-1.5">
          <span className="truncate text-body-medium text-text-primary">{me?.name}</span>
          <span className="truncate text-caption-1-regular text-text-secondary">{me?.email}</span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to={routes.profile} />} className={itemClass}>
          <RiUserLine aria-hidden className="size-4 text-foreground-icon-secondary" />
          {formatMessage(CONSOLE_PAGES.profile.title)}
        </DropdownMenuItem>
        {hasPlan ? (
          <DropdownMenuItem render={<Link to={routes.profile} search={{ tab: "plan" }} />} className={itemClass}>
            <RiPriceTag3Line aria-hidden className="size-4 text-foreground-icon-secondary" />
            {formatMessage({ id: "feature.plan.panel.title", defaultMessage: "Plan" })}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem className={itemClass} onClick={() => logout.mutate()}>
          <RiLogoutBoxRLine aria-hidden className="size-4 text-foreground-icon-secondary" />
          {formatMessage({ id: "console.header.signOut", defaultMessage: "Sign out" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
