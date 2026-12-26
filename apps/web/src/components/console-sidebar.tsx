import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConsoleNav } from "@/components/console-nav";
import { ConsolePrefs } from "@/components/console-prefs";
import { ConsoleProfileMenu } from "@/components/console-profile-menu";
import { IconTooltip } from "@/components/icon-tooltip";
import { SidebarLabel } from "@/components/sidebar-label";
import { useConsoleNav } from "@/hooks/use-console-nav";
import { routes } from "@/router";

const OPEN_KEY = "mtt:sidebar-open";

function readOpen(): boolean {
  try {
    return localStorage.getItem(OPEN_KEY) === "true";
  } catch {
    return false;
  }
}

export type ConsoleSidebarProps = {
  /** Inside the mobile sheet: always expanded, closes on navigation. */
  mobile?: boolean;
  onClose?: () => void;
};

/**
 * The console's full-height rail: product, page links, preferences and account. On desktop it folds
 * to icons (the default) and back with the edge handle or ⌘B / Ctrl+B; the choice is remembered.
 */
export function ConsoleSidebar({ mobile = false, onClose }: ConsoleSidebarProps): ReactElement {
  const { formatMessage } = useIntl();
  const sections = useConsoleNav();
  const [open, setOpen] = useState(() => mobile || readOpen());
  const collapsed = !mobile && !open;

  const persistOpen = useCallback((next: boolean) => {
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, String(next));
    } catch {
      // Private mode: the rail still toggles, it just isn't remembered.
    }
  }, []);

  useEffect(() => {
    if (mobile) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "b" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        persistOpen(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobile, open, persistOpen]);

  const toggleLabel = collapsed
    ? formatMessage({ id: "console.nav.expand", defaultMessage: "Expand navigation" })
    : formatMessage({ id: "console.nav.collapse", defaultMessage: "Collapse navigation" });

  const rail = (
    <aside
      data-collapsed={collapsed ? "true" : "false"}
      className={cx(
        "group/sidebar relative flex h-full shrink-0 flex-col gap-3 bg-rail text-foreground-icon-secondary",
        "duration-300 ease-morph motion-safe:transition-width",
        mobile
          ? "oa-squircle w-full border border-separator-border p-3"
          : "w-64 px-3 py-4 data-[collapsed=true]:w-16 data-[collapsed=true]:px-3.5",
      )}
    >
      <Link
        to={routes.console}
        activeOptions={{ exact: true }}
        onClick={onClose}
        aria-label="Mesh Things"
        className="-mx-1 flex items-center gap-2 rounded-2lg p-1 outline-hidden group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:gap-0 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <img src="/brand/snscl-b-p-square.svg" alt="" aria-hidden className="size-8 shrink-0 rounded-sm dark:hidden" />
        <img
          src="/brand/snscl-w-p-square.svg"
          alt=""
          aria-hidden
          className="hidden size-8 shrink-0 rounded-sm dark:block"
        />
        <SidebarLabel>
          <span className="text-body-medium whitespace-nowrap text-text-primary">Mesh Things</span>
        </SidebarLabel>
      </Link>

      <div className="-mx-1 min-h-0 flex-1 scrollbar-none overflow-y-auto px-1">
        <ConsoleNav sections={sections} collapsed={collapsed} onNavigate={onClose} />
      </div>

      <div className="flex shrink-0 flex-col gap-3 group-data-[collapsed=true]/sidebar:items-center">
        <ConsolePrefs onNavigate={onClose} />
        <ConsoleProfileMenu onNavigate={onClose} />
      </div>
    </aside>
  );

  if (mobile) {
    return rail;
  }
  return (
    <div className="relative h-full">
      {rail}
      {/* Outside the rail so it floats on the content card's edge. */}
      <IconTooltip label={toggleLabel} side="right">
        <button
          type="button"
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          onClick={() => persistOpen(!open)}
          className="group/toggle absolute inset-s-full top-1/2 ms-0.5 flex h-12 w-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <span
            aria-hidden
            className="h-8 w-1 rounded-full bg-separator-border-strong transition-colors group-hover/toggle:bg-foreground-icon-secondary"
          />
        </button>
      </IconTooltip>
    </div>
  );
}
