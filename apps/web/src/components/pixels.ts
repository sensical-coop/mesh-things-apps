/** Square pixels on a canvas, in an ordered dither. Sizes are CSS pixels. */
export type Surface = { context: CanvasRenderingContext2D; width: number; height: number };

/** 24 hourly CO₂ readings in ppm, the sample day of the landing's chart. */
export const CO2: ReadonlyArray<number> = [
  455, 450, 448, 452, 460, 480, 540, 610, 690, 720, 705, 660, 640, 668, 702, 731, 718, 690, 710, 780, 880, 1020, 1110,
  1180,
];
export const CO2_LIMIT = 1000;

function bayer2(x: number, y: number): number {
  const value = Math.floor(x) / 2 + Math.floor(y) ** 2 * 0.75;
  return value - Math.floor(value);
}
const bayer4 = (x: number, y: number) => bayer2(x / 2, y / 2) * 0.25 + bayer2(x, y);
const bayer8 = (x: number, y: number) => bayer4(x / 2, y / 2) * 0.25 + bayer2(x, y);

function smoothstep(low: number, high: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

type Column = { x: number; column: number; top: number; width: number; cell: number; depth: number };

/** One column `top` cells high: solid at the top, breaking up over `depth` cells. */
function drawColumn({ context, height }: Surface, { x, column, top, width, cell, depth }: Column): void {
  let from: number | null = null;
  for (let y = top; y >= -1; y--) {
    const lit = y >= 0 && 1 - smoothstep(0.1, 1.05, (top - y) / depth) * 0.86 > bayer8(column, y);
    if (lit) {
      from ??= y;
    } else if (from !== null) {
      context.fillRect(x, height - (from + 1) * cell, width, (from - y) * cell);
      from = null;
    }
  }
}

/**
 * An invented signal with a daily rhythm; one day spans `day` 0 to 1, and the result stays under 1. `drift` moves
 * the ripples and leaves the day in place.
 */
function sampleReading(day: number, drift = 0): number {
  const daylight = 0.5 - 0.5 * Math.cos(Math.PI * 2 * day);
  const ripple = day + drift;
  return (
    0.13 +
    0.66 * daylight ** 1.3 +
    0.13 * daylight * Math.sin(ripple * 17 + 1) +
    0.03 * Math.sin(ripple * 41) +
    0.02 * Math.sin(ripple * 97)
  );
}

/** Bars across the whole surface; `readingAt` gives the reading of a column. */
function drawBars(surface: Surface, peak: number, depth: number, readingAt: (column: number) => number): void {
  const cell = 6;
  const columns = Math.ceil(surface.width / cell);
  for (let left = 0; left < columns; left += 3) {
    const top = Math.floor(readingAt(left) * (peak / cell));
    for (const column of [left, left + 1]) {
      drawColumn(surface, { x: column * cell, column, top, width: cell, cell, depth: depth / cell });
    }
  }
}

export function drawHeroBars(surface: Surface, seconds: number): void {
  const { width, height } = surface;
  // Narrow screens keep the bars low, clear of the text.
  const peak = height * (0.26 + 0.11 * smoothstep(0.6, 1.4, width / height));
  drawBars(surface, peak, height * 0.4, (left) => sampleReading(((left + seconds * 2) / 170) * 0.62 + 0.13));
}

/**
 * The same signal from dawn to noon: the bars rise from left to right, then ripple until they settle at 5 seconds.
 * On a wide surface the climb waits until the bars are past the form on the left.
 */
export function drawMorningBars(surface: Surface, seconds: number): void {
  const { width, height } = surface;
  const dayAt = width < 1024 ? (x: number) => 0.13 + 0.42 * x : (x: number) => 0.56 * x ** 2;
  const drift = 0.07 * seconds * (1 - seconds / 10);
  drawBars(surface, height, height, (left) => {
    const x = (left * 6) / width;
    const rest = Math.min(1, Math.max(0, 1 - (seconds - 0.5 * x) / 0.9));
    return (1 - rest ** 3) * sampleReading(dayAt(x), drift);
  });
}

/** One bar per hour, on a scale that starts at 0. The ones over the limit are solid coral, the others faint. */
export function drawCo2(surface: Surface): void {
  const { context, width, height } = surface;
  const [cell, gap] = width < 700 ? [3, 1] : [6, 2];
  const count = CO2.length;
  const wide = Math.max(2, Math.floor((width / cell + gap) / count) - gap);
  const step = (width - wide * cell) / (count - 1);
  const highest = Math.max(...CO2);
  for (const [hour, value] of CO2.entries()) {
    const top = Math.round(((value / highest) * height) / cell) - 1;
    context.globalAlpha = value > CO2_LIMIT ? 1 : 0.4;
    for (let i = 0; i < wide; i++) {
      const x = Math.round(hour * step) + i * cell;
      drawColumn(surface, { x, column: hour * 9 + i, top, width: cell, cell, depth: height / cell });
    }
  }
}
