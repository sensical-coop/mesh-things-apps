import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { ConsoleRail } from "./console-rail";

const OPEN_KEY = "mtt:sidebar-open";

function readOpen(): boolean {
  try {
    return localStorage.getItem(OPEN_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * The console's rail on desktop. It folds to icons (the default) and back with the edge handle
 * or ⌘B / Ctrl+B; the choice is remembered.
 */
export function ConsoleSidebar(): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(readOpen);
  const collapsed = !open;

  const persistOpen = useCallback((next: boolean) => {
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, String(next));
    } catch {
      // Private mode: the rail still toggles, it just isn't remembered.
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "b" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        persistOpen(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, persistOpen]);

  const toggleLabel = collapsed
    ? formatMessage({ id: "console.nav.expand", defaultMessage: "Expand navigation" })
    : formatMessage({ id: "console.nav.collapse", defaultMessage: "Collapse navigation" });

  return (
    <div className="relative h-full">
      <ConsoleRail
        collapsed={collapsed}
        className="w-64 px-3 py-4 data-[collapsed=true]:w-16 data-[collapsed=true]:px-3.5"
      />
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
