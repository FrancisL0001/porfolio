import { useId, type MouseEvent } from "react";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "../effects/useMediaQuery";
import { REVEAL_MS } from "../theme/reveal";
import { useTheme } from "../theme/ThemeProvider";

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

/**
 * One icon that morphs between a sun (shown in dark mode: "go light") and a moon:
 * the rays retract and spin away, the core swells, and a shadow slides in to carve the
 * crescent. Timed with the colour spill so both finish together.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const maskId = useId();
  const next = theme === "dark" ? "light" : "dark";
  const sun = theme === "dark";
  const transition = reducedMotion
    ? { duration: 0 }
    : { duration: (REVEAL_MS * 0.85) / 1000, ease: [0.65, 0, 0.35, 1] as const };

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={`Switch to ${next} theme`}
      whileTap={reducedMotion ? undefined : { scaleX: 1.18, scaleY: 0.82 }}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-muted transition-colors duration-200 hover:text-fg"
    >
      <svg aria-hidden viewBox="0 0 24 24" width={20} height={20} data-icon={sun ? "sun" : "moon"}>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          {/* The shadow that carves the moon: parked off-icon while it's a sun. */}
          <motion.circle
            r="7"
            fill="black"
            initial={false}
            animate={sun ? { cx: 30, cy: -6 } : { cx: 17.5, cy: 7 }}
            transition={transition}
          />
        </mask>
        <motion.circle
          cx="12"
          cy="12"
          fill="currentColor"
          mask={`url(#${maskId})`}
          initial={false}
          animate={{ r: sun ? 5 : 8.5 }}
          transition={transition}
        />
        <motion.g
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          initial={false}
          animate={sun ? { rotate: 0, scale: 1, opacity: 1 } : { rotate: 90, scale: 0.3, opacity: 0 }}
          transition={transition}
        >
          {RAYS.map((angle) => (
            <line key={angle} x1="12" y1="2.5" x2="12" y2="4.5" transform={`rotate(${angle} 12 12)`} />
          ))}
        </motion.g>
      </svg>
    </motion.button>
  );
}
