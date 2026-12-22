import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePrefersReducedMotion } from "../effects/useMediaQuery";
import { useTheme } from "../theme/ThemeProvider";

const SPRING = { type: "spring", stiffness: 520, damping: 22 } as const;

/** Sun/moon swap with a squash-and-stretch: the old icon squashes away, the new one springs in. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${next} theme`}
      whileTap={reducedMotion ? undefined : { scaleX: 1.18, scaleY: 0.82 }}
      className="grid size-11 cursor-pointer place-items-center overflow-hidden rounded-full text-muted transition-colors duration-200 hover:text-fg"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -90, scaleX: 1.5, scaleY: 0.3, opacity: 0 }}
          animate={{ rotate: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
          exit={{ rotate: 90, scaleX: 0.5, scaleY: 1.5, opacity: 0 }}
          transition={reducedMotion ? { duration: 0 } : SPRING}
          className="grid place-items-center"
        >
          {theme === "dark" ? <Sun aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
