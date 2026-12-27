const MISSED_INTERVALS = 5;
const DEFAULT_PUBLISH_INTERVAL_SECONDS = 300;

/** True when last_seen is older than five publish intervals. Never-seen is silent. */
export function isSilent(
  lastSeen: string | null,
  publishIntervalSeconds: number | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!lastSeen) {
    return true;
  }
  const intervalMs =
    (publishIntervalSeconds && publishIntervalSeconds > 0 ? publishIntervalSeconds : DEFAULT_PUBLISH_INTERVAL_SECONDS) *
    1000;
  const seen = Date.parse(lastSeen);
  if (!Number.isFinite(seen)) {
    return true;
  }
  return seen + MISSED_INTERVALS * intervalMs < nowMs;
}
