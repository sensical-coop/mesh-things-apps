import { useLocale } from "@mtt/features/locale/use-locale";
import { useSyncExternalStore } from "react";
import { formatWhen, toRelative } from "@/lib/format";

const TICK_MS = 15_000;

// One timer for every label on the page, stopped while the tab is hidden.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick(): void {
  for (const listener of listeners) {
    listener();
  }
}

function schedule(): void {
  clearInterval(timer);
  timer = listeners.size > 0 && !document.hidden ? setInterval(tick, TICK_MS) : undefined;
}

function onVisibilityChange(): void {
  if (!document.hidden) {
    tick();
  }
  schedule();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibilityChange);
    schedule();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      schedule();
    }
  };
}

/** A value read off the clock. The component renders again only when the value changes, not on every tick. */
export function useClock<T extends string | boolean | null>(read: () => T): T {
  return useSyncExternalStore(subscribe, read, read);
}

/** How long ago, kept true while the page stays open; the full date when `iso` doesn't parse. */
export function useRelative(iso: string | null): string | null {
  const [locale] = useLocale();
  return useClock(() => (iso ? (toRelative(iso, locale) ?? formatWhen(iso, locale)) : null));
}
