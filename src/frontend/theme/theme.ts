export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "theme";
export const DEFAULT_THEME: Theme = "dark";

/** Resolve a stored value into a valid theme. Anything unrecognized falls back to dark. */
export function resolveTheme(stored: string | null): Theme {
  return stored === "light" ? "light" : DEFAULT_THEME;
}

export function readStoredTheme(): Theme {
  try {
    return resolveTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME; // storage blocked (private mode, sandboxed iframe)
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Persistence is best-effort.
  }
}
