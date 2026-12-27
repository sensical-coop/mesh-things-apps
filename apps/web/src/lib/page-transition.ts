import type { ParsedLocation } from "@tanstack/react-router";
import { flushSync } from "react-dom";
import { consolePath, routes } from "@/router";

export type PageMove = "forward" | "back" | "fade";

/** Later than this after the click, a slide would answer nothing: the page fades in instead. */
const LATE_MS = 100;

/** Where a console page sits: its section ("" is the home) and the record it shows, if any. */
function place(pathname: string): { section: string; record: string | undefined } | null {
  const [, root, section = "", record] = pathname.split("/");
  return `/${root}` === routes.console ? { section, record } : null;
}

/**
 * How the page at `to` replaces the one at `from`: a record comes in from the right, what is above it from
 * the left, unrelated sections fade. `steps` is negative for the browser's Back. Null outside the console.
 */
export function pageMove(from: string, to: string, steps: number): PageMove | null {
  if (steps < 0) {
    const undone = pageMove(to, from, 0);
    return undone && (undone === "fade" ? "fade" : "back");
  }
  const a = place(from);
  const b = place(to);
  if (!a || !b) {
    return null;
  }
  // A device belongs to its mesh, though each has its own section.
  const intoMeshes = a.section === consolePath(routes.devices) && b.section === consolePath(routes.meshes);
  if (b.record) {
    return a.record && intoMeshes ? "back" : "forward";
  }
  return a.record && (!b.section || b.section === a.section || intoMeshes) ? "back" : "fade";
}

function moveBetween(from: ParsedLocation, to: ParsedLocation): PageMove | null {
  return pageMove(from.pathname, to.pathname, to.state.__TSR_index - from.state.__TSR_index);
}

let startedAt = 0;
let swiped = false;
// An iOS swipe back has already animated the page.
window.addEventListener("popstate", (event) => {
  swiped = event.hasUAVisualTransition;
});

export function markNavigation(): void {
  startedAt = performance.now();
}

type LocationChange = { fromLocation?: ParsedLocation; toLocation: ParsedLocation; pathChanged: boolean };

/** The router's `defaultViewTransition`: names the move for page-transitions.css, or false to just change. */
export const pageTransition = {
  types: ({ fromLocation, toLocation, pathChanged }: LocationChange): Array<string> | false => {
    const animated = swiped;
    swiped = false;
    // A dialog or the phone's nav sheet closing is the motion already.
    if (animated || !pathChanged || !fromLocation || document.querySelector('[role="dialog"]')) {
      return false;
    }
    const move = moveBetween(fromLocation, toLocation);
    return move ? ["page", performance.now() - startedAt > LATE_MS ? "fade" : move] : false;
  },
};

/** For the router's `onRendered`: focus follows the page, to its heading, or on the browser's Back to the link that was opened. */
export function focusPage({ fromLocation, toLocation, pathChanged }: LocationChange): void {
  const main = document.querySelector<HTMLElement>("#main-content");
  if (!main || !fromLocation || !pathChanged || !moveBetween(fromLocation, toLocation)) {
    return;
  }
  const opened =
    toLocation.state.__TSR_index < fromLocation.state.__TSR_index
      ? main.querySelector<HTMLElement>(`a[href="${fromLocation.pathname}"]`)
      : null;
  const heading = main.querySelector<HTMLElement>("h1");
  // A record's heading has no text until it loads.
  const target = opened ?? (heading?.textContent?.trim() ? heading : main);
  if (target === heading) {
    heading.tabIndex = -1;
  }
  target.focus({ preventScroll: true });
}

/** Changes a page's tab with its panel sliding towards the tab picked. */
export function changeTab<T extends string>(tabs: ReadonlyArray<T>, from: T, to: T, change: () => void): void {
  const panel = document.querySelector("[data-page-tab]:not([hidden])");
  const scroller = panel?.closest("[data-page]");
  if (
    !panel ||
    !scroller ||
    !("startViewTransition" in document) ||
    !CSS.supports("selector(:active-view-transition-type(tab))")
  ) {
    change();
    return;
  }
  // The pictures aren't clipped by the scroller they were taken in.
  const height = scroller.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
  document.documentElement.style.setProperty("--page-tab-height", `${height}px`);
  const transition = document.startViewTransition({
    update: () => flushSync(change),
    types: ["tab", tabs.indexOf(to) < tabs.indexOf(from) ? "back" : "forward"],
  });
  // Rejected when another change interrupts this one, or the window is hidden.
  transition.ready.catch(() => {});
}
