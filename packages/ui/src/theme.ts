const THEME_STORAGE_KEY = "boardui:theme";
export const THEME_EVENT = "boardui-theme";

export const THEMES = {
  light: "light",
  dark: "dark",
} as const;

export type Theme = (typeof THEMES)[keyof typeof THEMES];

/** OA body is white, so a first visit is light. */
const DEFAULT_THEME: Theme = THEMES.light;

export const themeInitScript = [
  "(function(){try{",
  `var stored=localStorage.getItem("${THEME_STORAGE_KEY}");`,
  `var dark=(stored||"${DEFAULT_THEME}")==="${THEMES.dark}";`,
  'document.documentElement.classList.toggle("dark",dark)',
  "}catch(e){",
  'document.documentElement.classList.remove("dark")',
  "}})();",
].join("");

function applyTheme(theme: Theme): void {
  const root = globalThis.document?.documentElement;
  if (!root) {
    return;
  }
  root.classList.toggle("dark", theme === THEMES.dark);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode */
  }
  globalThis.dispatchEvent(new Event(THEME_EVENT));
}

export function getTheme(): Theme {
  const root = globalThis.document?.documentElement;
  if (!root) {
    return DEFAULT_THEME;
  }
  return root.classList.contains("dark") ? THEMES.dark : THEMES.light;
}

export function toggleTheme(): Theme {
  const next = getTheme() === THEMES.dark ? THEMES.light : THEMES.dark;
  applyTheme(next);
  return next;
}
