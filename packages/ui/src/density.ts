const DENSITY_STORAGE_KEY = "boardui:density";

/** Row heights of every table, in the order the control steps through them. `oa.css` holds the pixels. */
const DENSITIES = ["default", "comfortable", "compact"] as const;
export type Density = (typeof DENSITIES)[number];

const isDensity = (value: unknown): value is Density => DENSITIES.some((density) => density === value);

export function getDensity(): Density {
  const current = document.documentElement.dataset.density;
  return isDensity(current) ? current : "default";
}

/** Applies the density a previous visit chose. */
export function initDensity(): void {
  try {
    const stored = localStorage.getItem(DENSITY_STORAGE_KEY);
    if (isDensity(stored)) {
      document.documentElement.dataset.density = stored;
    }
  } catch {
    /* private mode */
  }
}

export function cycleDensity(): Density {
  const next = DENSITIES[(DENSITIES.indexOf(getDensity()) + 1) % DENSITIES.length] ?? "default";
  document.documentElement.dataset.density = next;
  try {
    localStorage.setItem(DENSITY_STORAGE_KEY, next);
  } catch {
    /* private mode */
  }
  return next;
}
