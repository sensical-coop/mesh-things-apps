/** True when last_seen is older than `missed` publish intervals. Never-seen is silent. */
export function isSilent(
  lastSeen: string | null,
  publishIntervalSeconds: number | null | undefined,
  nowMs = Date.now(),
  missed = 5,
): boolean {
  if (!lastSeen) {
    return true;
  }
  const intervalMs = (publishIntervalSeconds && publishIntervalSeconds > 0 ? publishIntervalSeconds : 300) * 1000;
  const seen = Date.parse(lastSeen);
  if (!Number.isFinite(seen)) {
    return true;
  }
  return seen + missed * intervalMs < nowMs;
}
