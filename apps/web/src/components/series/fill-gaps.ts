export type TimedValue = { time: string; value: number | null };

// Caps how many synthetic points a single gap can insert, so a bad/huge window
// guess can't blow up the chart's data array.
const MAX_FILLED_GAP_POINTS = 500;

function median(values: Array<number>): number | null {
  if (!values.length) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const midValue = sorted[mid];
  if (midValue === undefined) {
    return null;
  }
  if (sorted.length % 2 === 0 && mid > 0) {
    const lower = sorted[mid - 1] ?? midValue;
    return (lower + midValue) / 2;
  }
  return midValue;
}

export function fillTimeGaps(points: Array<TimedValue>, stepMs: number | null): Array<TimedValue> {
  const first = points[0];
  if (points.length < 2 || !first) {
    return points;
  }

  const deltas: Array<number> = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    if (!prev || !cur) {
      continue;
    }
    const delta = Date.parse(cur.time) - Date.parse(prev.time);
    if (Number.isFinite(delta) && delta > 0) {
      deltas.push(delta);
    }
  }
  const typicalStep = median(deltas);
  const referenceStep = stepMs ? Math.max(typicalStep ?? 0, stepMs) : typicalStep;
  if (!referenceStep) {
    return points;
  }

  const result: Array<TimedValue> = [first];
  for (let i = 1; i < points.length; i++) {
    const prev = result.at(-1);
    const next = points[i];
    if (!prev || !next) {
      continue;
    }
    const prevMs = Date.parse(prev.time);
    const nextMs = Date.parse(next.time);
    const gap = nextMs - prevMs;
    if (Number.isFinite(prevMs) && Number.isFinite(nextMs) && gap > referenceStep * 1.5) {
      const bucketCount = Math.min(Math.round(gap / referenceStep) - 1, MAX_FILLED_GAP_POINTS);
      for (let b = 1; b <= bucketCount; b++) {
        result.push({ time: new Date(prevMs + b * referenceStep).toISOString(), value: null });
      }
    }
    result.push(next);
  }
  return result;
}
