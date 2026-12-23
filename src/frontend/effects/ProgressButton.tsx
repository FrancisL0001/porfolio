import type { ReactNode } from "react";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "./useMediaQuery";

export type ProgressState = "idle" | "loading" | "done";

/** How long the liquid takes to fill. Callers hold "loading" at least this long so the fill completes. */
export const PROGRESS_MIN_MS = 2500;

const MORPH_S = 0.35;
// Download-like progress: bursts and stalls, settling just short of full until the work is done.
const FILL_X = ["-100%", "-82%", "-74%", "-48%", "-40%", "-18%", "-8%"];
const FILL_TIMES = [0, 0.12, 0.3, 0.45, 0.62, 0.82, 1];

interface ProgressButtonProps {
  state: ProgressState;
  children: ReactNode;
  /** Announced to assistive tech while loading. */
  loadingLabel: string;
}

/** Leading edge of the liquid: a vertical sine wave that rolls continuously. */
function WaveEdge() {
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 10 40"
      preserveAspectRatio="none"
      className="absolute top-0 -right-[7px] h-[200%] w-2 text-accent"
      animate={{ y: ["-50%", "0%"] }}
      transition={{ duration: 0.6, ease: "linear", repeat: Infinity }}
    >
      <path d="M0 0 H5 Q10 5 5 10 T5 20 T5 30 T5 40 H0 Z" fill="currentColor" />
    </motion.svg>
  );
}

/**
 * Button to progress bar: on submit the button stretches into a long, slim track that
 * fills with liquid like a download, then completes when the work is done.
 */
export function ProgressButton({ state, children, loadingLabel }: ProgressButtonProps) {
  const reducedMotion = usePrefersReducedMotion();
  const busy = state !== "idle";

  if (reducedMotion) {
    return (
      <button
        type="submit"
        disabled={busy}
        className="flex min-h-11 w-56 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary shadow-glow px-6 font-medium text-primary-fg disabled:cursor-default"
      >
        {state === "idle" ? children : state === "loading" ? "Sending…" : "Sent"}
      </button>
    );
  }

  return (
    // Fixed-height row: the morph never shifts the layout below it.
    <div className="flex h-11 items-center">
      <motion.button
        type="submit"
        disabled={busy}
        aria-label={busy ? loadingLabel : undefined}
        initial={false}
        animate={busy ? { width: "100%", height: 12 } : { width: "14rem", height: 44 }}
        transition={{ duration: MORPH_S, ease: [0.65, 0, 0.35, 1] }}
        className={`relative cursor-pointer overflow-hidden rounded-full font-medium disabled:cursor-default ${
          busy ? "bg-line" : "bg-primary text-primary-fg shadow-glow hover:opacity-90"
        }`}
      >
        <motion.span
          className="relative flex items-center justify-center gap-2 px-6"
          animate={{ opacity: busy ? 0 : 1 }}
          transition={{ duration: 0.15 }}
        >
          {children}
        </motion.span>

        {busy && (
          <span role="progressbar" aria-label={loadingLabel} className="absolute inset-0">
            <motion.span
              aria-hidden
              data-testid="liquid"
              className="absolute inset-0 bg-primary"
              initial={{ x: "-100%" }}
              animate={state === "done" ? { x: "0%" } : { x: FILL_X }}
              transition={
                state === "done"
                  ? { duration: 0.3, ease: "easeOut" }
                  : { duration: PROGRESS_MIN_MS / 1000 - MORPH_S, delay: MORPH_S, times: FILL_TIMES, ease: "easeInOut" }
              }
            >
              {state === "loading" && <WaveEdge />}
              {/* Surface shine sliding along the liquid. */}
              <motion.span
                className="absolute inset-y-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.45),transparent)]"
                animate={{ x: ["-100%", "300%"] }}
                transition={{ duration: 1.1, ease: "easeInOut", repeat: Infinity }}
              />
              <span className="absolute inset-x-0 top-0.5 h-px bg-white/40" />
            </motion.span>
          </span>
        )}
      </motion.button>
    </div>
  );
}
