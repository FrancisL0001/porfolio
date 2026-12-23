import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ResourceState } from "../data/useApiResource";
import { usePrefersReducedMotion } from "../effects/useMediaQuery";
import { Magnetic } from "../effects/Magnetic";

interface ResourceViewProps<T> {
  state: ResourceState<T>;
  retry: () => void;
  /** Lowercase noun used in status text, e.g. "experience" → "couldn't load experience". */
  noun: string;
  skeleton: ReactNode;
  emptyText: string;
  children: (data: T) => ReactNode;
}

/**
 * Loading / error / empty / success frame for API-backed sections.
 * Skeleton handoff: placeholders cross-fade into the real content.
 */
export function ResourceView<T extends readonly unknown[]>({
  state,
  retry,
  noun,
  skeleton,
  emptyText,
  children,
}: ResourceViewProps<T>) {
  const reducedMotion = usePrefersReducedMotion();
  const fade = reducedMotion
    ? {}
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.25 } };

  return (
    <div aria-busy={state.status === "loading"}>
      <AnimatePresence mode="wait" initial={false}>
        {state.status === "loading" && (
          <motion.div key="loading" {...fade}>
            <p className="sr-only">Loading {noun}…</p>
            {skeleton}
          </motion.div>
        )}

        {state.status === "error" && (
          <motion.div key="error" {...fade} role="alert" className="rounded-2xl border border-line p-8">
            <p className="font-mono text-sm text-agent-coral">error: couldn't load {noun}</p>
            <Magnetic>
              <button
                type="button"
                onClick={retry}
                className="mt-4 min-h-11 cursor-pointer rounded-full border border-line px-5 text-sm transition-colors duration-200 hover:border-fg"
              >
                Try again
              </button>
            </Magnetic>
          </motion.div>
        )}

        {state.status === "success" && (
          <motion.div key="success" {...fade}>
            {state.data.length === 0 ? <p className="font-mono text-sm text-muted">{emptyText}</p> : children(state.data)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
