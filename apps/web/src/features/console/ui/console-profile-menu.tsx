import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiLogoutBoxRLine, RiUserLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { OwnerAvatar } from "@/features/auth/ui/owner-avatar";
import { useLogout } from "@/features/auth/use-logout";
import { useMe } from "@/features/auth/use-me";
import { routes } from "@/router";
import { CONSOLE_PAGES } from "../pages";
import { SidebarLabel } from "./sidebar-label";

const itemClass =
  "gap-2 px-2 py-1.5 text-body-medium hover:bg-dropdown-item-hover-background focus:bg-dropdown-item-hover-background data-highlighted:bg-dropdown-item-hover-background";

export function ConsoleProfileMenu({ onNavigate }: { onNavigate?: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const logout = useLogout();
  const name = me?.name || me?.email || "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={formatMessage(CONSOLE_PAGES.profile.title)}
            className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-full outline-hidden group-data-[collapsed=true]/sidebar:w-auto group-data-[collapsed=true]/sidebar:gap-0 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          />
        }
      >
        <OwnerAvatar name={name} />
        <SidebarLabel>
          <span className="truncate text-caption-1-medium text-text-primary">{name}</span>
        </SidebarLabel>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-auto min-w-56">
        <div className="flex flex-col px-2 py-1.5">
          <span className="truncate text-body-medium text-text-primary">{me?.name}</span>
          <span className="truncate text-caption-1-regular text-text-secondary">{me?.email}</span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to={routes.profile} onClick={onNavigate} />} className={itemClass}>
          <RiUserLine aria-hidden className="size-4 text-foreground-icon-secondary" />
          {formatMessage(CONSOLE_PAGES.profile.title)}
        </DropdownMenuItem>
        <DropdownMenuItem className={itemClass} onClick={() => logout.mutate()}>
          <RiLogoutBoxRLine aria-hidden className="size-4 text-foreground-icon-secondary" />
          {formatMessage({ id: "console.header.signOut", defaultMessage: "Sign out" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
