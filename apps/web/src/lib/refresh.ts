/** How often live figures refresh while a tab is open. */
export const REFRESH_MS = 60_000;

/** For what changes slowly, or is only watched in the background. */
export const SLOW_REFRESH_MS = 5 * REFRESH_MS;

const LONG_LIST = 200;

/** A public mesh lists over a thousand devices, more than a megabyte each time: long lists refresh every 5 minutes. */
export function deviceListRefreshMs(count: number): number {
  return count > LONG_LIST ? SLOW_REFRESH_MS : REFRESH_MS;
}
