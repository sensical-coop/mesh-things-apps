/** Square pixels on a canvas, in the ordered dither of the sign-in backdrop. Sizes are CSS pixels. */
export type Surface = { context: CanvasRenderingContext2D; width: number; height: number };

/** 24 hourly temperatures, the sample day of the landing's chart. */
export const TEMPERATURES: ReadonlyArray<number> = [
  17.2, 16.4, 15.8, 15.1, 14.6, 14.1, 14.3, 15.6, 17.9, 20.2, 22.1, 23.8, 25.2, 26.4, 27.1, 27.3, 26.8, 25.9, 24.9,
  24.2, 23.6, 23.1, 22.7, 22.4,
];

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

/** An invented signal with a daily rhythm; one day spans `day` 0 to 1, and the result stays under 1. */
function sampleReading(day: number): number {
  const daylight = 0.5 - 0.5 * Math.cos(Math.PI * 2 * day);
  return (
    0.13 +
    0.66 * daylight ** 1.3 +
    0.13 * daylight * Math.sin(day * 17 + 1) +
    0.03 * Math.sin(day * 41) +
    0.02 * Math.sin(day * 97)
  );
}

export function drawHeroBars(surface: Surface, seconds: number): void {
  const cell = 6;
  const columns = Math.ceil(surface.width / cell);
  const rows = Math.ceil(surface.height / cell);
  // Narrow screens keep the bars low, clear of the text.
  const peak = rows * (0.26 + 0.11 * smoothstep(0.6, 1.4, columns / rows));
  for (let left = 0; left < columns; left += 3) {
    const top = Math.floor(sampleReading(((left + seconds * 2) / 170) * 0.62 + 0.13) * peak);
    for (const column of [left, left + 1]) {
      drawColumn(surface, { x: column * cell, column, top, width: cell, cell, depth: rows * 0.4 });
    }
  }
}

/** One bar per hour, on a scale that starts at 0 °C. */
export function drawTemperatures(surface: Surface): void {
  const { width, height } = surface;
  const [cell, gap] = width < 700 ? [3, 1] : [6, 2];
  const count = TEMPERATURES.length;
  const wide = Math.max(2, Math.floor((width / cell + gap) / count) - gap);
  const step = (width - wide * cell) / (count - 1);
  const highest = Math.max(...TEMPERATURES);
  for (const [hour, value] of TEMPERATURES.entries()) {
    const top = Math.round(((value / highest) * height) / cell) - 1;
    for (let i = 0; i < wide; i++) {
      const x = Math.round(hour * step) + i * cell;
      drawColumn(surface, { x, column: hour * 9 + i, top, width: cell, cell, depth: height / cell });
    }
  }
}
