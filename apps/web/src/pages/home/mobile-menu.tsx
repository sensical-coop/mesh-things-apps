import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { Popover, PopoverContent, PopoverTrigger } from "@mtt/ui/vendor/shadcn/popover";
import { RiMenuLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { routes } from "@/router";
import { LandingNav } from "./nav";

/** What the header has no room for below `lg`. */
export function LandingMobileMenu(): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  // A followed link takes the reader to its section: focus must not return to the header.
  const followed = useRef(false);
  const follow = () => {
    followed.current = true;
    setOpen(false);
  };
  const label = formatMessage({ id: "page.home.header.menu", defaultMessage: "Menu" });
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        followed.current = false;
        setOpen(next);
      }}
    >
      <PopoverTrigger aria-label={label} className="landing-control lg:hidden">
        <RiMenuLine aria-hidden />
      </PopoverTrigger>
      <PopoverContent aria-label={label} align="end" finalFocus={() => !followed.current} className="lg:hidden">
        <LandingNav onFollow={follow} className="flex flex-col px-2" />
        <div className="flex items-center justify-between border-t px-2 pt-2">
          <Link to={routes.login} className="landing-link">
            {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
          </Link>
          <div className="flex">
            <LanguageSwitcher textClass="landing-control" />
            <ThemeToggleButton iconClass="landing-control" />
          </div>
        </div>
        <Link
          to={routes.signup}
          className="landing-button landing-button-coral landing-button-small text-center sm:hidden"
        >
          {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
        </Link>
      </PopoverContent>
    </Popover>
  );
}
