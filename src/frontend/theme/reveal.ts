import { waterFrames, type Point } from "./water";

export const REVEAL_MS = 900;

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

/**
 * Run `apply` (which must update the DOM synchronously) as a View Transition: the new theme
 * spills over the old one from `origin` in a water-like shape. Without View Transition
 * support, or with reduced motion, `apply` just runs immediately.
 */
export function revealTheme(origin: Point, apply: () => void): void {
  const doc = document as ViewTransitionDocument;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  if (!doc.startViewTransition || reducedMotion) {
    apply();
    return;
  }

  const root = document.documentElement;
  root.classList.add("theme-switching"); // pauses per-element colour transitions during the snapshot swap
  const transition = doc.startViewTransition(apply);
  transition.ready
    .then(() => {
      const frames = waterFrames(origin, window.innerWidth, window.innerHeight, {
        seed: Math.floor(Math.random() * 2 ** 31),
      });
      root.animate(
        { clipPath: frames.map((d) => `path("${d}")`) },
        { duration: REVEAL_MS, easing: "linear", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => undefined); // transition skipped: the theme is applied regardless
  transition.finished.finally(() => root.classList.remove("theme-switching")).catch(() => undefined);
}
