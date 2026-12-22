import { createContext, use, useCallback, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { revealTheme } from "./reveal";
import { applyTheme, readStoredTheme, type Theme } from "./theme";
import type { Point } from "./water";

interface ThemeContextValue {
  theme: Theme;
  /** With an origin (viewport coordinates), the new theme spills out from that point. */
  toggleTheme: (origin?: Point) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  const toggleTheme = useCallback(
    (origin?: Point) => {
      const next: Theme = theme === "dark" ? "light" : "dark";
      // Synchronous on purpose: a View Transition snapshots the DOM right after this returns.
      const apply = () => {
        applyTheme(next);
        flushSync(() => setTheme(next));
      };
      if (origin) revealTheme(origin, apply);
      else apply();
    },
    [theme],
  );

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
