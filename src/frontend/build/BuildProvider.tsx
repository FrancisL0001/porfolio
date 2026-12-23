import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useMediaQuery, usePrefersReducedMotion } from "../effects/useMediaQuery";

export const COARSE_POINTER = "(pointer: coarse)";
const JUMP_SETTLE_MS = 200; // scrolling idle this long ends an anchor jump
const JUMP_MAX_MS = 1500; // an anchor jump that never scrolls (already there) ends anyway

export interface BuildContextValue {
  /** False with reduced motion or outside a provider: everything shows finished, no cursors. */
  enabled: boolean;
  cursorCount: number;
  isBuilt: (id: string) => boolean;
  markBuilt: (id: string) => void;
  /** Section id an in-flight anchor jump is heading to, or null. Sections passed on the way skip their build. */
  jumpTarget: () => string | null;
  /** Subscribe to "finish now" signals (any pointer press or keypress). */
  onInterrupt: (listener: () => void) => () => void;
}

const DISABLED: BuildContextValue = {
  enabled: false,
  cursorCount: 0,
  isBuilt: () => true,
  markBuilt: () => {},
  jumpTarget: () => null,
  onInterrupt: () => () => {},
};

const BuildContext = createContext<BuildContextValue>(DISABLED);

export const useBuildContext = () => useContext(BuildContext);

/** Scope of one visit: a root built inside it never builds again while it stays mounted. */
export function BuildProvider({ children }: { children: ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const coarse = useMediaQuery(COARSE_POINTER);
  const built = useRef(new Set<string>());
  const jump = useRef<string | null>(null);
  const listeners = useRef(new Set<() => void>());

  useEffect(() => {
    let settle: number | undefined;
    let cap: number | undefined;
    const endJump = () => {
      jump.current = null;
      window.clearTimeout(settle);
      window.clearTimeout(cap);
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      const id = link?.getAttribute("href")?.slice(1);
      if (!id) return;
      jump.current = id;
      window.clearTimeout(cap);
      cap = window.setTimeout(endJump, JUMP_MAX_MS);
    };
    const onScroll = () => {
      if (jump.current === null) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(endJump, JUMP_SETTLE_MS);
    };
    const interrupt = () => listeners.current.forEach((listener) => listener());

    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", interrupt, true);
    window.addEventListener("keydown", interrupt, true);
    return () => {
      endJump();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", interrupt, true);
      window.removeEventListener("keydown", interrupt, true);
    };
  }, []);

  const value = useMemo<BuildContextValue>(
    () => ({
      enabled: !reducedMotion,
      cursorCount: coarse ? 2 : 4,
      isBuilt: (id) => built.current.has(id),
      markBuilt: (id) => void built.current.add(id),
      jumpTarget: () => jump.current,
      onInterrupt: (listener) => {
        listeners.current.add(listener);
        return () => void listeners.current.delete(listener);
      },
    }),
    [reducedMotion, coarse],
  );

  return <BuildContext value={value}>{children}</BuildContext>;
}
