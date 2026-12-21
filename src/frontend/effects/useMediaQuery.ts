import { useSyncExternalStore } from "react";

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER = "(pointer: fine)";

/** Live boolean for a CSS media query. False during SSR or without matchMedia. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener("change", onChange);
      return () => list?.removeEventListener("change", onChange);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION);
}

/** Pointer-driven effects run only for mouse/trackpad users who allow motion. */
export function usePointerEffects(): boolean {
  const finePointer = useMediaQuery(FINE_POINTER);
  const reducedMotion = usePrefersReducedMotion();
  return finePointer && !reducedMotion;
}
