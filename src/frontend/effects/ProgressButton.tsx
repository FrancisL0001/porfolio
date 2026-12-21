import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "./useMediaQuery";

export type ProgressState = "idle" | "loading" | "done";

interface ProgressButtonProps {
  state: ProgressState;
  children: ReactNode;
  loadingLabel: string;
  doneLabel: string;
}

/**
 * Button to progress bar: while loading, the button turns into a track with an accent
 * bar filling along its bottom edge (eased toward ~90%, since real progress is unknown),
 * then fills solid on done. The label always sits on a single background, so contrast holds.
 */
export function ProgressButton({ state, children, loadingLabel, doneLabel }: ProgressButtonProps) {
  const reducedMotion = usePrefersReducedMotion();
  const busy = state !== "idle";
  const fill = state === "idle" ? 0 : state === "loading" ? 0.9 : 1;

  const look =
    state === "loading"
      ? "border-line bg-surface text-fg"
      : "border-transparent bg-accent text-accent-fg" + (state === "idle" ? " hover:opacity-90" : "");

  return (
    <button
      type="submit"
      disabled={busy}
      className={`relative min-h-11 w-full cursor-pointer overflow-hidden rounded-full border px-6 font-medium transition-colors duration-200 disabled:cursor-default sm:w-56 ${look}`}
    >
      <span className="relative flex items-center justify-center gap-2">
        {state === "idle" && children}
        {state === "loading" && <span className="font-mono text-sm">{loadingLabel}</span>}
        {state === "done" && (
          <>
            <Check aria-hidden size={16} />
            {doneLabel}
          </>
        )}
      </span>
      {state === "loading" && (
        <motion.span
          aria-hidden
          data-testid="progress-bar"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: fill }}
          transition={reducedMotion ? { duration: 0 } : { duration: 2.4, ease: [0.1, 0.6, 0.3, 1] }}
        />
      )}
    </button>
  );
}
