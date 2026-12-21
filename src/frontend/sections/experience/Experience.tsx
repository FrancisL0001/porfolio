import { AnimatePresence, motion } from "motion/react";
import { fetchExperiences } from "../../data/experiences";
import { useApiResource } from "../../data/useApiResource";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { ExperienceCardSkeleton } from "./ExperienceCard";
import { Flythrough } from "./Flythrough";
import { Timeline } from "./Timeline";

export function Experience() {
  const { state, retry } = useApiResource(fetchExperiences);
  const reducedMotion = usePrefersReducedMotion();
  const fade = reducedMotion
    ? {}
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.25 } };

  return (
    <div aria-busy={state.status === "loading"}>
      {/* Skeleton handoff: placeholders cross-fade into the real content. */}
      <AnimatePresence mode="wait" initial={false}>
        {state.status === "loading" && (
          <motion.div key="loading" {...fade} className="space-y-6">
            <p className="sr-only">Loading experience…</p>
            <ExperienceCardSkeleton />
            <ExperienceCardSkeleton />
          </motion.div>
        )}

        {state.status === "error" && (
          <motion.div key="error" {...fade} role="alert" className="rounded-2xl border border-line p-8">
            <p className="font-mono text-sm text-agent-coral">error: couldn't load experience</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 min-h-11 cursor-pointer rounded-full border border-line px-5 text-sm transition-colors duration-200 hover:border-fg"
            >
              Try again
            </button>
          </motion.div>
        )}

        {state.status === "success" && (
          <motion.div key="success" {...fade}>
            {state.data.length === 0 ? (
              <p className="font-mono text-sm text-muted">Nothing on the timeline yet.</p>
            ) : reducedMotion ? (
              <Timeline experiences={state.data} />
            ) : (
              <Flythrough experiences={state.data} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
