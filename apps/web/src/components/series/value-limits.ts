/** The values a channel is expected to stay within; null leaves that side open. */
export type ValueLimits = { min: number | null; max: number | null };

/**
 * What a fitted y axis must also reach so a broken limit shows: the limit itself, when every value is past it.
 * A limit the data stays clear of doesn't stretch the axis (a sensor's -40 to 85 would flatten a day of readings).
 */
export function axisReach(values: Array<number>, { min, max }: ValueLimits): { min?: number; max?: number } {
  if (!values.length) {
    return {};
  }
  return {
    ...(max !== null && Math.min(...values) > max ? { min: max } : {}),
    ...(min !== null && Math.max(...values) < min ? { max: min } : {}),
  };
}

/** `10 – 45`, `≥ 10` or `≤ 45`; null without limits. */
export function limitsLabel({ min, max }: ValueLimits, format: (value: number) => string): string | null {
  if (min !== null && max !== null) {
    return `${format(min)} – ${format(max)}`;
  }
  if (min !== null) {
    return `≥ ${format(min)}`;
  }
  return max !== null ? `≤ ${format(max)}` : null;
}
